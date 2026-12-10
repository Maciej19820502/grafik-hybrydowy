import { useState } from 'react';
import { buildContext } from '../../domain/context';
import { checkRules, DEFAULT_RULES, requiredOfficeDays } from '../../domain/rules';
import { OFFICES, type PartialWeekRule, type Rules } from '../../domain/types';
import { validateSchedule } from '../../domain/validator';
import { P4_DESC, P4_LABEL, UI } from '../../texts/pl';
import { Callout } from '../common';
import { useStore } from '../store';
import { ScenarioButtons } from './FeasibilityView';

export function RulesView() {
  const st = useStore();
  const { state } = st;
  const [r, setR] = useState<Rules>(structuredClone(state.rules));
  const [errors, setErrors] = useState<string[]>([]);
  const num = (v: string) => (v.trim() === '' ? NaN : Number(v));

  const save = () => {
    const errs = checkRules(r);
    setErrors(errs);
    if (errs.length) return;
    st.update((s) => ({ ...s, rules: r }));
    st.setBlockedReport(false);
    if (st.assignments) {
      const ctx = buildContext({ ...state.plan, employees: state.employees, rules: r, absences: state.absences, calendar: state.calendar, pins: state.pins });
      const n = validateSchedule(ctx, st.assignments).length;
      st.setFlash(n ? { kind: 'warn', text: UI.rules.savedViolations(n) } : { kind: 'ok', text: UI.rules.saved });
    } else st.setFlash({ kind: 'ok', text: UI.rules.saved });
  };

  return (
    <section aria-labelledby="rules-title">
      <h1 id="rules-title">{UI.rules.title}</h1>
      <p>{UI.rules.intro}</p>
      <ScenarioButtons />
      {errors.length > 0 && (
        <Callout kind="err" title={UI.common.problem}>
          <ul>
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </Callout>
      )}
      <form
        className="form rules-form"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <fieldset>
          <legend>{UI.rules.p1}</legend>
          {OFFICES.map((o) => (
            <label key={o}>
              {o === 'A' ? UI.rules.officeA : UI.rules.officeB}
              <input type="number" min={0} max={50} value={Number.isNaN(r.minStaff[o]) ? '' : r.minStaff[o]} onChange={(e) => setR({ ...r, minStaff: { ...r.minStaff, [o]: num(e.target.value) } })} />
            </label>
          ))}
        </fieldset>
        <fieldset>
          <legend>{UI.rules.p2}</legend>
          {OFFICES.map((o) => (
            <label key={o}>
              {o === 'A' ? UI.rules.officeA : UI.rules.officeB}
              <input
                type="number"
                min={0}
                max={50}
                placeholder={UI.common.unlimited}
                value={r.maxStaff[o] === null ? '' : r.maxStaff[o]!}
                onChange={(e) => setR({ ...r, maxStaff: { ...r.maxStaff, [o]: e.target.value.trim() === '' ? null : Number(e.target.value) } })}
              />
            </label>
          ))}
        </fieldset>
        <fieldset>
          <legend>{UI.rules.p3}</legend>
          <label>
            Dni
            <input type="number" min={0} max={5} value={Number.isNaN(r.minDaysFullWeek) ? '' : r.minDaysFullWeek} onChange={(e) => setR({ ...r, minDaysFullWeek: num(e.target.value) })} />
          </label>
        </fieldset>
        <fieldset>
          <legend>{UI.rules.p4}</legend>
          {(['PROPORTIONAL', 'PROPORTIONAL_DOWN', 'RIGID'] as PartialWeekRule[]).map((k) => (
            <label key={k} className="radio">
              <input type="radio" name="p4" checked={r.partialWeekRule === k} onChange={() => setR({ ...r, partialWeekRule: k })} />
              <span>
                <strong>{P4_LABEL[k]}</strong>
                {k === 'PROPORTIONAL' && ' (domyślny)'}: {P4_DESC[k]}
              </span>
            </label>
          ))}
          <p className="table-title">{UI.rules.p4Table}</p>
          <table className="data-table compact" aria-label={UI.rules.p4Table}>
            <thead>
              <tr>
                <th scope="row">{UI.rules.D}</th>
                {[0, 1, 2, 3, 4, 5].map((d) => (
                  <th key={d} scope="col">
                    {d}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">{UI.rules.req}</th>
                {[0, 1, 2, 3, 4, 5].map((d) => (
                  <td key={d}>{Number.isNaN(r.minDaysFullWeek) ? '–' : requiredOfficeDays(r.minDaysFullWeek, d, r.partialWeekRule)}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </fieldset>
        <fieldset>
          <legend>P5–P7</legend>
          <label className="check">
            <input type="checkbox" checked={r.allowSurplus} onChange={(e) => setR({ ...r, allowSurplus: e.target.checked })} /> {UI.rules.p5}
          </label>
          <label className="check">
            <input type="checkbox" checked={r.allowSwapBelowMin} onChange={(e) => setR({ ...r, allowSwapBelowMin: e.target.checked })} /> {UI.rules.p6}
          </label>
          <label className="check">
            <input type="checkbox" checked={r.swapNeedsAdminApproval} onChange={(e) => setR({ ...r, swapNeedsAdminApproval: e.target.checked })} /> {UI.rules.p7}
          </label>
        </fieldset>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary">
            {UI.common.save}
          </button>
          <button type="button" className="btn" onClick={() => setR(structuredClone(DEFAULT_RULES))}>
            {UI.rules.reset}
          </button>
        </div>
      </form>
    </section>
  );
}
