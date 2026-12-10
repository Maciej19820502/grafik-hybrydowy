import { useState } from 'react';
import { longPL, shortPL, todayISO } from '../../domain/dates';
import { cellStatus } from '../../domain/schedule';
import { checkGiver, isPending, proposeSwap, respondSwap, swapCandidates, withdrawSwap } from '../../domain/swaps';
import { statusOffice, type ISODate } from '../../domain/types';
import { dowShort, STATUS_LABEL, UI } from '../../texts/pl';
import { Callout, cls, Modal } from '../common';
import { useStore } from '../store';

export function EmployeeMonth() {
  const st = useStore();
  const { ctx, assignments, state } = st;
  const me = state.actingAs;
  const emp = ctx.employees.find((e) => e.id === me);
  const [proposeFor, setProposeFor] = useState<ISODate | null>(null);
  if (!emp) return null;
  const today = todayISO();
  return (
    <section aria-labelledby="emp-title">
      <h1 id="emp-title">{UI.emp.title(emp.code)}</h1>
      {!emp.active && <Callout kind="warn" title={UI.emp.inactive} />}
      {!assignments && <Callout kind="info" title={UI.emp.noSchedule} />}
      <div className="emp-weeks">
        {ctx.weeks.map((w) => {
          const req = ctx.required(me, w);
          const got = assignments ? ctx.availDays(me, w).filter((d) => statusOffice(assignments[me]?.[d])).length : 0;
          const ok = got >= req;
          const days = w.days.filter((d) => ctx.dayMap.get(d)!.dow <= 5);
          return (
            <section key={w.id} className="panel emp-week" aria-label={`Tydzień ${w.label}`}>
              <h2>
                {w.label}{' '}
                <span className={cls('counter', assignments && !ok && 'bad')}>
                  {assignments && (ok ? '✓ ' : '⚠ ')}
                  {UI.emp.weekCounter(got, req)}
                </span>
              </h2>
              <ul className="emp-days">
                {days.map((d) => {
                  const day = ctx.dayMap.get(d)!;
                  const s = assignments || day.kind !== 'WORK' || ctx.isAbsent(me, d) ? cellStatus(ctx, assignments ?? {}, me, d) : null;
                  const canPropose = assignments && statusOffice(s ?? undefined) && d >= today && day.kind === 'WORK';
                  return (
                    <li key={d} className={cls('emp-day', s && `st-${s}`)}>
                      <span className="emp-date">
                        {dowShort(day.dow)} {shortPL(d)}
                      </span>
                      <span className="emp-status">{day.holidayName ?? (s ? STATUS_LABEL[s] : '—')}</span>
                      {canPropose && (
                        <button type="button" className="btn btn-small" onClick={() => setProposeFor(d)}>
                          {UI.emp.propose}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
      {proposeFor && <ProposeDialog date={proposeFor} onClose={() => setProposeFor(null)} />}
    </section>
  );
}

function ProposeDialog({ date, onClose }: { date: ISODate; onClose: () => void }) {
  const st = useStore();
  const { state } = st;
  const me = state.actingAs;
  const env = st.swapEnv();
  const giverErrors = checkGiver(env, me, date);
  const cands = swapCandidates(env, me, date);
  const [pick, setPick] = useState('');
  const [err, setErr] = useState<string[]>([]);
  const office = statusOffice(env.assignments[me]?.[date]) ?? '?';
  const send = () => {
    if (!pick) return setErr([UI.emp.pickPerson]);
    const r = proposeSwap(env, state.notices, me, pick, date, st.nowIso());
    if (!r.ok) return setErr(r.errors);
    st.applySwapResult(r);
    st.setFlash({ kind: 'ok', text: UI.emp.sent });
    onClose();
  };
  return (
    <Modal
      title={UI.emp.proposeTitle(longPL(date))}
      onClose={onClose}
      footer={
        <button type="button" className="btn btn-primary" onClick={send} disabled={giverErrors.length > 0}>
          {UI.emp.send}
        </button>
      }
    >
      <p>{UI.emp.proposeIntro(office)}</p>
      {giverErrors.length > 0 && (
        <Callout kind="err" title={giverErrors.join(' ')} />
      )}
      {err.length > 0 && <Callout kind="err" title={err.join(' ')} />}
      <fieldset disabled={giverErrors.length > 0}>
        <legend>{UI.emp.allowed}</legend>
        {cands
          .filter((c) => c.allowed)
          .map((c) => (
            <label key={c.employeeId} className="radio">
              <input type="radio" name="swap-to" value={c.employeeId} checked={pick === c.employeeId} onChange={() => setPick(c.employeeId)} /> {c.code}
            </label>
          ))}
      </fieldset>
      <h3>{UI.emp.notAllowed}</h3>
      <ul className="disallowed">
        {cands
          .filter((c) => !c.allowed)
          .map((c) => (
            <li key={c.employeeId} aria-disabled="true">
              <span className="code">{c.code}</span>: {c.reason}
            </li>
          ))}
      </ul>
    </Modal>
  );
}

export function EmployeeInbox() {
  const st = useStore();
  const { state, ctx } = st;
  const me = state.actingAs;
  const code = (id: string) => ctx.employees.find((e) => e.id === id)?.code ?? '?';
  const incoming = state.swaps.filter((s) => s.toId === me && s.status === 'OCZEKUJE');
  const outgoing = state.swaps.filter((s) => s.fromId === me);
  const notices = state.notices.filter((n) => n.employeeId === me).slice().reverse();
  const act = (fn: () => ReturnType<typeof respondSwap>, okText: (r: ReturnType<typeof respondSwap>) => string) => {
    const r = fn();
    st.applySwapResult(r);
    st.setFlash(r.ok ? { kind: 'ok', text: okText(r) } : { kind: 'err', text: r.errors.join(' ') });
  };
  return (
    <section aria-labelledby="inbox-title">
      <h1 id="inbox-title">{UI.nav.inbox}</h1>
      <h2>{UI.emp.incoming}</h2>
      {incoming.length === 0 ? (
        <p>{UI.emp.noIncoming}</p>
      ) : (
        <ul className="cards">
          {incoming.map((s) => (
            <li key={s.id} className="card">
              <p>
                <strong>{code(s.fromId)}</strong> proponuje: {longPL(s.date)} przejmujesz jego dzień w <strong>biurze {s.office}</strong>, on pracuje zdalnie.
              </p>
              <div className="actions">
                <button type="button" className="btn btn-primary btn-small" onClick={() => act(() => respondSwap(st.swapEnv(), state.notices, s.id, true, st.nowIso()), (r) => (r.ok && r.proposal.status === 'CZEKA_NA_ADMINA' ? UI.emp.acceptedAdmin : UI.emp.accepted))}>
                  {UI.emp.accept}
                </button>
                <button type="button" className="btn btn-small" onClick={() => act(() => respondSwap(st.swapEnv(), state.notices, s.id, false, st.nowIso()), () => UI.emp.declined)}>
                  {UI.emp.decline}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <h2>{UI.emp.outgoing}</h2>
      {outgoing.length === 0 ? (
        <p>{UI.emp.noOutgoing}</p>
      ) : (
        <ul className="cards">
          {outgoing.map((s) => (
            <li key={s.id} className="card">
              {longPL(s.date)}: biuro {s.office} → {code(s.toId)}. Status: <strong>{UI.swaps.statusLabel[s.status]}</strong>
              {isPending(s) && (
                <button type="button" className="btn btn-small" onClick={() => act(() => withdrawSwap(st.swapEnv(), state.notices, s.id, st.nowIso()), () => UI.emp.withdrawn)}>
                  {UI.emp.withdraw}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <h2>{UI.emp.notices}</h2>
      {notices.length === 0 ? (
        <p>{UI.emp.noNotices}</p>
      ) : (
        <>
          <ul className="notices">
            {notices.map((n) => (
              <li key={n.id} className={n.read ? 'read' : 'unread'}>
                {!n.read && <span className="sr-only">Nowe: </span>}
                {n.text}
              </li>
            ))}
          </ul>
          <button type="button" className="btn btn-small" onClick={() => st.update((s) => ({ ...s, notices: s.notices.map((n) => (n.employeeId === me ? { ...n, read: true } : n)) }))}>
            {UI.emp.markRead}
          </button>
        </>
      )}
    </section>
  );
}
