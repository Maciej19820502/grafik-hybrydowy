import { useState } from 'react';
import { checkAbsence } from '../../domain/absences';
import { buildContext } from '../../domain/context';
import { longPL, shortPL } from '../../domain/dates';
import type { RepairProposal } from '../../domain/repair';
import { cancelSwapsForAbsences } from '../../domain/swaps';
import type { Absence, AbsenceKind } from '../../domain/types';
import { ABSENCE_KIND, STATUS_LABEL, UI } from '../../texts/pl';
import { Callout, Modal } from '../common';
import { useStore } from '../store';

const emptyDraft = (): Partial<Absence> => ({ employeeId: '', from: '', to: '', kind: 'URLOP_WYPOCZYNKOWY', comment: '' });
let seq = 0;

export function AbsencesView() {
  const st = useStore();
  const { state, ctx } = st;
  const [draft, setDraft] = useState<Partial<Absence>>(emptyDraft());
  const [errors, setErrors] = useState<string[]>([]);
  const [pending, setPending] = useState<{ absences: Absence[]; proposal: RepairProposal; cancelled: number; mode: 'add' | 'remove' } | null>(null);
  const code = (id: string) => ctx.employees.find((e) => e.id === id)?.code ?? '?';
  const editing = !!draft.id;

  const submit = () => {
    const check = checkAbsence(ctx, draft, state.absences);
    setErrors(check.errors);
    if (check.errors.length) return;
    const abs: Absence = {
      id: draft.id ?? `abs-${Date.now().toString(36)}-${++seq}`,
      employeeId: draft.employeeId!,
      from: draft.from!,
      to: draft.to!,
      kind: draft.kind as AbsenceKind,
      comment: draft.comment?.trim() || undefined,
    };
    const next = editing ? state.absences.map((a) => (a.id === abs.id ? abs : a)) : [...state.absences, abs];
    stage(next, 'add', check.warnings);
  };

  const stage = (next: Absence[], mode: 'add' | 'remove', warnings: string[] = []) => {
    const proposal = st.previewAbsences(next);
    const newCtx = buildContext({ ...state.plan, employees: state.employees, rules: state.rules, absences: next, calendar: state.calendar, pins: state.pins });
    const cancelled = cancelSwapsForAbsences(newCtx, state.swaps, [], '').cancelled.length;
    if (!proposal) {
      st.commitAbsences(next, null);
      finish(mode, warnings);
      return;
    }
    setPending({ absences: next, proposal, cancelled, mode });
  };

  const finish = (mode: 'add' | 'remove', warnings: string[] = []) => {
    setPending(null);
    setDraft(emptyDraft());
    st.setFlash({ kind: warnings.length ? 'warn' : 'ok', text: [mode === 'add' ? UI.abs.saved : UI.abs.removed, ...warnings].join(' ') });
  };

  const fmtChange = (c: RepairProposal['changes'][number]) => `${code(c.employeeId)}: ${shortPL(c.date)} ${STATUS_LABEL[c.from]} → ${STATUS_LABEL[c.to]}`;

  return (
    <section aria-labelledby="abs-title">
      <h1 id="abs-title">{UI.abs.title}</h1>
      <form
        className="form abs-form"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <h2>{editing ? UI.abs.editForm : UI.abs.form}</h2>
        {errors.length > 0 && (
          <Callout kind="err" title={UI.common.problem}>
            <ul>
              {errors.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </Callout>
        )}
        <div className="form-row">
          <label>
            {UI.abs.employee}
            <select value={draft.employeeId} onChange={(e) => setDraft({ ...draft, employeeId: e.target.value })} name="employee">
              <option value="">{UI.abs.choose}</option>
              {state.employees
                .filter((e) => e.active)
                .map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.code}
                  </option>
                ))}
            </select>
          </label>
          <label>
            {UI.abs.from}
            <input type="date" name="from" value={draft.from} onChange={(e) => setDraft({ ...draft, from: e.target.value, to: draft.to || e.target.value })} />
          </label>
          <label>
            {UI.abs.to}
            <input type="date" name="to" value={draft.to} onChange={(e) => setDraft({ ...draft, to: e.target.value })} />
          </label>
          <label>
            {UI.abs.kind}
            <select name="kind" value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value as AbsenceKind })}>
              {Object.entries(ABSENCE_KIND).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label>
          {UI.abs.comment}
          <input type="text" name="comment" maxLength={200} value={draft.comment ?? ''} onChange={(e) => setDraft({ ...draft, comment: e.target.value })} />
        </label>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary">
            {editing ? UI.abs.saveEdit : UI.abs.add}
          </button>
          {editing && (
            <button type="button" className="btn" onClick={() => setDraft(emptyDraft())}>
              {UI.common.cancel}
            </button>
          )}
        </div>
      </form>

      <h2>{UI.abs.list}</h2>
      {state.absences.length === 0 ? (
        <p>{UI.abs.none}</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">{UI.abs.employee}</th>
              <th scope="col">{UI.abs.from}</th>
              <th scope="col">{UI.abs.to}</th>
              <th scope="col">{UI.abs.kind}</th>
              <th scope="col">{UI.abs.workDays}</th>
              <th scope="col">{UI.abs.comment}</th>
              <th scope="col">
                <span className="sr-only">Akcje</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {[...state.absences]
              .sort((a, b) => a.from.localeCompare(b.from))
              .map((a) => (
                <tr key={a.id}>
                  <th scope="row">{code(a.employeeId)}</th>
                  <td>{longPL(a.from)}</td>
                  <td>{longPL(a.to)}</td>
                  <td>{ABSENCE_KIND[a.kind]}</td>
                  <td>{checkAbsence(ctx, a, []).workDays.length}</td>
                  <td>{a.comment}</td>
                  <td className="actions">
                    <button type="button" className="btn btn-small" onClick={() => setDraft({ ...a })}>
                      {UI.common.edit}
                    </button>
                    <button type="button" className="btn btn-small btn-danger" onClick={() => stage(state.absences.filter((x) => x.id !== a.id), 'remove')}>
                      {UI.common.remove}
                    </button>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      )}

      {pending && (
        <Modal
          title={pending.mode === 'remove' ? UI.abs.removeTitle : UI.abs.repairTitle}
          onClose={() => setPending(null)}
          footer={
            <>
              {pending.proposal.feasible ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    st.commitAbsences(pending.absences, pending.proposal.assignments);
                    finish(pending.mode);
                  }}
                >
                  {pending.mode === 'remove' ? UI.abs.removeWithRepair : UI.abs.accept}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => {
                    st.commitAbsences(pending.absences, pending.proposal.assignments, true);
                    finish(pending.mode);
                  }}
                >
                  {UI.abs.acceptAnyway}
                </button>
              )}
              <button
                type="button"
                className="btn"
                onClick={() => {
                  st.commitAbsences(pending.absences, null);
                  finish(pending.mode);
                }}
              >
                {pending.mode === 'remove' ? UI.abs.removeOnly : UI.abs.onlyAbsence}
              </button>
            </>
          }
        >
          {pending.mode === 'remove' && <p>{UI.abs.removeIntro}</p>}
          {pending.mode === 'add' && <p>{UI.abs.repairIntro}</p>}
          {!pending.proposal.feasible && (
            <Callout kind="err" title={UI.abs.impossible}>
              <ul>
                {pending.proposal.problems.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </Callout>
          )}
          {pending.proposal.changes.some((c) => c.kind !== 'NAPRAWA') && (
            <>
              <h3>{UI.abs.absenceLines}</h3>
              <ul className="changes">
                {pending.proposal.changes
                  .filter((c) => c.kind !== 'NAPRAWA')
                  .map((c) => (
                    <li key={`${c.employeeId}${c.date}`}>{fmtChange(c)}</li>
                  ))}
              </ul>
            </>
          )}
          <h3>{UI.abs.repairLines}</h3>
          {pending.proposal.changes.some((c) => c.kind === 'NAPRAWA') ? (
            <ul className="changes repair-changes">
              {pending.proposal.changes
                .filter((c) => c.kind === 'NAPRAWA')
                .map((c) => (
                  <li key={`${c.employeeId}${c.date}`}>
                    <strong>{fmtChange(c)}</strong>
                  </li>
                ))}
            </ul>
          ) : (
            <p className="no-repair">{UI.abs.noRepair}</p>
          )}
          {pending.cancelled > 0 && <Callout kind="warn" title={UI.abs.cancelledSwaps(pending.cancelled)} />}
        </Modal>
      )}
    </section>
  );
}
