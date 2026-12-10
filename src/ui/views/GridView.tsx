import { useMemo, useState } from 'react';
import type { PlanContext } from '../../domain/context';
import { longPL, shortPL } from '../../domain/dates';
import { cellStatus } from '../../domain/schedule';
import { computeKpis } from '../../domain/stats';
import { cap } from '../../domain/rules';
import { OFFICES, officeStatus, statusOffice, type Assignments, type CellStatus, type ISODate, type Violation, type WorkStatus } from '../../domain/types';
import { dowShort, monthName, STATUS_LABEL, STATUS_SHORT, UI } from '../../texts/pl';
import { Callout, cls, Modal } from '../common';
import { exportXlsx } from '../exportXlsx';
import { useStore } from '../store';

const fmt = (n: number) => n.toLocaleString('pl-PL', { maximumFractionDigits: 1 });

export function GridView() {
  const st = useStore();
  const { ctx, assignments, violations, state } = st;
  const [edit, setEdit] = useState<{ emp: string; date: ISODate } | null>(null);
  const kpis = useMemo(() => computeKpis(ctx, assignments), [ctx, assignments]);
  const otherMonth = state.schedule && !assignments;

  const doGenerate = (seed?: number) => {
    const ok = st.generate({ seed });
    if (ok) st.setFlash({ kind: 'ok', text: seed && seed !== 1 ? UI.grid.variantDone(seed) : UI.grid.generated });
  };

  return (
    <section aria-labelledby="grid-title">
      <div className="toolbar no-print">
        <h1 id="grid-title">
          {UI.nav.grid}: {monthName(state.plan.month)} {state.plan.year}
        </h1>
        <div className="toolbar-buttons">
          {!assignments ? (
            <button type="button" className="btn btn-primary" onClick={() => doGenerate()}>
              {UI.grid.generate}
            </button>
          ) : (
            <>
              <button type="button" className="btn btn-primary" onClick={() => doGenerate(state.seed)}>
                {UI.grid.recalc}
              </button>
              <button type="button" className="btn" onClick={() => doGenerate(state.seed + 1)}>
                {UI.grid.variant}
              </button>
              <button type="button" className="btn" onClick={() => exportXlsx(ctx, assignments, state)}>
                {UI.grid.xlsx}
              </button>
              <button type="button" className="btn" onClick={() => window.print()}>
                {UI.grid.print}
              </button>
            </>
          )}
        </div>
      </div>
      <h1 className="print-only">
        {UI.appTitle}: {monthName(state.plan.month)} {state.plan.year}
      </h1>

      {otherMonth && <Callout kind="warn" title={UI.grid.otherMonth} />}
      {!assignments && !otherMonth && (
        <Callout kind="info" title={UI.grid.noSchedule}>
          {UI.grid.noScheduleHint}
        </Callout>
      )}
      {assignments && state.schedule?.bestEffort && violations.length > 0 && <Callout kind="err" title={UI.grid.bestEffortBanner(violations.length)} />}
      {assignments && !state.schedule?.bestEffort && violations.length > 0 && (
        <Callout kind="warn" title={UI.grid.rulesChanged(violations.length)}>
          <p>{UI.grid.rulesChangedHint}</p>
          <button type="button" className="btn btn-primary" onClick={() => doGenerate(state.seed)}>
            {UI.grid.recalc}
          </button>
        </Callout>
      )}
      {assignments && violations.length === 0 && <Callout kind="ok" title={UI.grid.okBanner} />}

      <MonthGrid ctx={ctx} a={assignments} violations={violations} onEdit={(emp, date) => setEdit({ emp, date })} pins={state.pins} />
      <p className="legend">{UI.grid.legend}</p>

      {violations.length > 0 && (
        <section className="panel">
          <h2>
            {UI.grid.violations} ({violations.length})
          </h2>
          <ul className="violations">
            {violations.map((v, i) => (
              <li key={i}>
                <span aria-hidden="true">⚠</span> <strong>{v.rule}</strong>: {v.message}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="panel kpis no-print" aria-labelledby="kpi-title">
        <h2 id="kpi-title">{UI.kpi.title}</h2>
        <dl className="kpi-grid">
          <div>
            <dt>{UI.kpi.workDays}</dt>
            <dd>{kpis.workDays}</dd>
          </div>
          <div>
            <dt>{UI.kpi.required}</dt>
            <dd>{kpis.totalRequired}</dd>
          </div>
          <div>
            <dt>{UI.kpi.assigned}</dt>
            <dd>{assignments ? kpis.totalAssigned : '–'}</dd>
          </div>
          <div>
            <dt>{UI.kpi.avg}</dt>
            <dd>
              {assignments ? fmt(kpis.avgInOffices) : '–'}
              {assignments && <small> ({UI.kpi.avgOffice(fmt(kpis.avgOccupancy.A), fmt(kpis.avgOccupancy.B))})</small>}
            </dd>
          </div>
          <div>
            <dt>{UI.kpi.violations}</dt>
            <dd className={violations.length ? 'bad' : ''}>{assignments ? violations.length : '–'}</dd>
          </div>
        </dl>
      </section>

      {edit && <CellEditor emp={edit.emp} date={edit.date} onClose={() => setEdit(null)} />}
    </section>
  );
}

export function MonthGrid({
  ctx,
  a,
  violations,
  onEdit,
  pins,
}: {
  ctx: PlanContext;
  a: Assignments | null;
  violations: Violation[];
  onEdit?: (emp: string, date: ISODate) => void;
  pins: Record<string, Record<string, WorkStatus>>;
}) {
  const weekIndex = new Map(ctx.weeks.map((w, i) => [w.id, i + 1]));
  // kolumny: dni miesiąca + kolumna podsumowania po ostatnim dniu każdego planowanego tygodnia
  const cols: ({ type: 'day'; date: ISODate } | { type: 'week'; weekId: string })[] = [];
  ctx.days.forEach((d, i) => {
    cols.push({ type: 'day', date: d.date });
    const next = ctx.days[i + 1];
    if ((!next || next.weekId !== d.weekId) && weekIndex.has(d.weekId)) cols.push({ type: 'week', weekId: d.weekId });
  });
  const h2 = new Set(violations.filter((v) => v.rule === 'H2').map((v) => `${v.employeeId}|${v.weekId}`));
  const h1 = new Set(violations.filter((v) => v.rule === 'H1').map((v) => `${v.date}|${v.office}`));
  const h3 = new Set(violations.filter((v) => v.rule === 'H3').map((v) => `${v.employeeId}|${v.date}`));
  const count = (date: ISODate, f: (s: CellStatus) => boolean) => ctx.active.filter((e) => f(cellStatus(ctx, a ?? {}, e.id, date))).length;

  return (
    <div className="grid-wrap" tabIndex={0} aria-label="Siatka miesiąca (przewijana poziomo)">
      <table className="month-grid">
        <thead>
          <tr>
            <th scope="col" className="sticky-col">
              {UI.grid.employee}
            </th>
            {cols.map((c) =>
              c.type === 'day' ? (
                <DayHeader key={c.date} ctx={ctx} date={c.date} />
              ) : (
                <th key={`w${c.weekId}`} scope="col" className="week-col" title={UI.grid.weekSumTitle}>
                  {UI.grid.weekSum(weekIndex.get(c.weekId)!)}
                  <br />
                  <small>biuro/wym.</small>
                </th>
              ),
            )}
            <th scope="col" className="week-col">
              {UI.grid.monthSum}
            </th>
          </tr>
        </thead>
        <tbody>
          {ctx.employees.map((e) => {
            let monthGot = 0;
            let monthReq = 0;
            return (
              <tr key={e.id} className={e.active ? '' : 'inactive'}>
                <th scope="row" className="sticky-col">
                  {e.code}
                </th>
                {cols.map((c) => {
                  if (c.type === 'week') {
                    const w = ctx.weeks.find((x) => x.id === c.weekId)!;
                    if (!e.active) return <td key={c.weekId} className="week-col" />;
                    const req = ctx.required(e.id, w);
                    const got = a ? ctx.availDays(e.id, w).filter((d) => statusOffice(a[e.id]?.[d])).length : 0;
                    monthGot += got;
                    monthReq += req;
                    const bad = a && h2.has(`${e.id}|${w.id}`);
                    return (
                      <td key={c.weekId} className={cls('week-col', bad && 'bad')} title={`${w.label}: ${got} / ${req}`}>
                        {bad && <span aria-label="naruszenie">⚠ </span>}
                        {a ? got : '·'}/{req}
                      </td>
                    );
                  }
                  const status = a || ctx.dayMap.get(c.date)!.kind !== 'WORK' ? cellStatus(ctx, a ?? {}, e.id, c.date) : ctx.isAbsent(e.id, c.date) ? 'NIEOBECNOSC' : null;
                  const pinned = pins[e.id]?.[c.date];
                  const shown: CellStatus | null = status ?? (pinned || null);
                  const editable = !!onEdit && e.active && ctx.isAvailable(e.id, c.date);
                  const day = ctx.dayMap.get(c.date)!;
                  const title = `${e.code}, ${longPL(c.date)}: ${shown ? STATUS_LABEL[shown] : '—'}${day.holidayName ? ` (${day.holidayName})` : ''}${pinned ? ' – przypięte' : ''}`;
                  const bad = h3.has(`${e.id}|${c.date}`);
                  const content = (
                    <>
                      {bad && '⚠'}
                      {shown ? STATUS_SHORT[shown] : '·'}
                      {pinned && <span className="pin" aria-hidden="true">📌</span>}
                    </>
                  );
                  return (
                    <td key={c.date} className={cls('cell', shown && `st-${shown}`, day.kind !== 'WORK' && `k-${day.kind}`, bad && 'bad')}>
                      {editable ? (
                        <button type="button" className="cell-btn" title={title} aria-label={title} onClick={() => onEdit!(e.id, c.date)}>
                          {content}
                        </button>
                      ) : (
                        <span title={title}>{content}</span>
                      )}
                    </td>
                  );
                })}
                <td className="week-col month-col">{e.active ? `${a ? monthGot : '·'}/${monthReq}` : ''}</td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          {(
            [
              ['A', UI.grid.rowA, (s: CellStatus) => s === 'BIURO_A'],
              ['B', UI.grid.rowB, (s: CellStatus) => s === 'BIURO_B'],
              ['Z', UI.grid.rowZ, (s: CellStatus) => s === 'ZDALNIE'],
              ['N', UI.grid.rowN, (s: CellStatus) => s === 'NIEOBECNOSC'],
            ] as const
          ).map(([key, label, f]) => (
            <tr key={key} className="sum-row">
              <th scope="row" className="sticky-col">
                {label}
              </th>
              {cols.map((c) => {
                if (c.type === 'week') return <td key={`w${c.weekId}`} className="week-col" />;
                const day = ctx.dayMap.get(c.date)!;
                if (day.kind !== 'WORK' || (!a && key !== 'N')) return <td key={c.date} className={cls('sum', `k-${day.kind}`)} />;
                const n = count(c.date, f);
                const office = key === 'A' || key === 'B' ? key : null;
                const bad = office && h1.has(`${c.date}|${office}`);
                const limitTxt = office ? ` (min ${ctx.rules.minStaff[office]}, maks ${cap(ctx.rules.maxStaff[office]) === Infinity ? UI.common.unlimited : ctx.rules.maxStaff[office]})` : '';
                return (
                  <td key={c.date} className={cls('sum', bad && 'bad')} title={`${label}, ${shortPL(c.date)}: ${n}${limitTxt}`}>
                    {bad && <span aria-label="naruszenie">⚠</span>}
                    {n}
                  </td>
                );
              })}
              <td className="week-col" />
            </tr>
          ))}
        </tfoot>
      </table>
    </div>
  );
}

function DayHeader({ ctx, date }: { ctx: PlanContext; date: ISODate }) {
  const d = ctx.dayMap.get(date)!;
  return (
    <th scope="col" className={cls('day-col', `k-${d.kind}`)} title={d.holidayName ? `${longPL(date)}: ${d.holidayName}` : longPL(date)}>
      <span className="dnum">{Number(date.slice(8))}</span>
      <br />
      <small>{dowShort(d.dow)}</small>
      {d.kind === 'HOLIDAY' && (
        <>
          <br />
          <small className="hol" aria-label={d.holidayName}>
            św.
          </small>
        </>
      )}
    </th>
  );
}

function CellEditor({ emp, date, onClose }: { emp: string; date: ISODate; onClose: () => void }) {
  const st = useStore();
  const { ctx, assignments, state } = st;
  const e = ctx.employees.find((x) => x.id === emp)!;
  const current: WorkStatus = state.pins[emp]?.[date] ?? assignments?.[emp]?.[date] ?? 'ZDALNIE';
  const [status, setStatus] = useState<WorkStatus>(current);
  const [pin, setPin] = useState<boolean>(true);
  const wasPinned = !!state.pins[emp]?.[date];
  const save = () => {
    st.setCell(emp, date, status, pin);
    st.setFlash({ kind: 'ok', text: UI.cell.saved });
    onClose();
  };
  return (
    <Modal
      title={UI.cell.title(e.code, longPL(date))}
      onClose={onClose}
      footer={
        <>
          {wasPinned && (
            <button
              type="button"
              className="btn"
              onClick={() => {
                st.setCell(emp, date, current, false);
                onClose();
              }}
            >
              {UI.cell.unpin}
            </button>
          )}
          <button type="button" className="btn btn-primary" onClick={save}>
            {UI.common.save}
          </button>
        </>
      }
    >
      {!assignments && <p>{UI.cell.noScheduleNote}</p>}
      <fieldset>
        <legend>{UI.cell.status}</legend>
        {(['BIURO_A', 'BIURO_B', 'ZDALNIE'] as WorkStatus[]).map((s) => (
          <label key={s} className="radio">
            <input type="radio" name="cell-status" checked={status === s} onChange={() => setStatus(s)} /> {STATUS_LABEL[s]}
          </label>
        ))}
      </fieldset>
      <label className="check">
        <input type="checkbox" checked={pin} onChange={(ev) => setPin(ev.target.checked)} /> {UI.cell.pin}
      </label>
      {OFFICES.map((o) => {
        const n = assignments ? ctx.active.filter((x) => x.id !== emp && assignments[x.id]?.[date] === officeStatus(o)).length + (status === officeStatus(o) ? 1 : 0) : null;
        return n === null ? null : (
          <p key={o} className="muted">
            Biuro {o} tego dnia po zmianie: {n} (minimum {ctx.rules.minStaff[o]})
          </p>
        );
      })}
    </Modal>
  );
}
