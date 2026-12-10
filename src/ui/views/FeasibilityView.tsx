import { useMemo } from 'react';
import { shortPL } from '../../domain/dates';
import { suggestFixes } from '../../domain/feasibility';
import { maxTotal } from '../../domain/rules';
import type { Rules } from '../../domain/types';
import { UI } from '../../texts/pl';
import { Callout, cls } from '../common';
import { useStore } from '../store';

export function ScenarioButtons() {
  const st = useStore();
  const { state } = st;
  const on3 = () => {
    st.update((s) => ({ ...s, savedRules: s.savedRules ?? structuredClone(s.rules), rules: { ...s.rules, minStaff: { A: 3, B: 3 }, maxStaff: { A: 3, B: 3 } } }));
    st.setView('feasibility');
    st.setFlash(null);
  };
  const restore = () => {
    st.update((s) => (s.savedRules ? { ...s, rules: s.savedRules, savedRules: null } : s));
    st.setBlockedReport(false);
    st.setFlash({ kind: 'ok', text: UI.feas.restored });
  };
  return (
    <div className="scenario">
      <button type="button" className="btn" onClick={on3} title={UI.feas.scenario3Hint}>
        {UI.feas.scenario3}
      </button>
      <button type="button" className="btn" onClick={restore} disabled={!state.savedRules}>
        {UI.feas.restore}
      </button>
    </div>
  );
}

export function FeasibilityView() {
  const st = useStore();
  const { report, state, ctx } = st;
  const input = useMemo(() => ({ ...state.plan, employees: state.employees, rules: state.rules, absences: state.absences, calendar: state.calendar, pins: state.pins }), [state]);
  const suggestions = useMemo(() => (report.feasible ? [] : suggestFixes(input)), [report.feasible, input]);
  const apply = (patch: Partial<Rules>) => {
    const rules = { ...state.rules, ...patch };
    if (st.generate({ rules })) {
      st.setFlash({ kind: 'ok', text: UI.feas.applied });
      st.setView('grid');
    }
  };
  const bestEffort = () => {
    st.generate({ bestEffort: true });
    st.setView('grid');
  };
  const mt = maxTotal(state.rules);

  return (
    <section aria-labelledby="feas-title">
      <h1 id="feas-title">{UI.feas.title}</h1>
      <p>{UI.feas.intro}</p>
      <ScenarioButtons />
      {state.savedRules && <Callout kind="warn" title={UI.feas.scenarioOn} />}
      {report.feasible ? (
        <Callout kind="ok" title={UI.feas.feasible} />
      ) : (
        <Callout kind="err" title={st.blockedReport ? UI.grid.infeasibleTitle : UI.feas.infeasible(report.problems.length)}>
          {st.blockedReport && <p>{UI.grid.infeasibleHint}</p>}
          <h2>{UI.feas.problems}</h2>
          <ul className="problems">
            {report.problems.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
          <h2>{UI.feas.suggestions}</h2>
          {suggestions.length ? (
            <ul className="suggestions">
              {suggestions.map((s) => (
                <li key={s.id}>
                  <span>{s.text}</span>{' '}
                  <button type="button" className="btn btn-primary btn-small" onClick={() => apply(s.patch)}>
                    {UI.feas.apply}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p>{UI.feas.noSuggestions}</p>
          )}
          <button type="button" className="btn btn-danger" onClick={bestEffort}>
            {UI.grid.bestEffort}
          </button>
        </Callout>
      )}

      <h2>{UI.feas.weekTable}</h2>
      <p className="muted">
        Miejsca w dniu = min(P2 A + P2 B = {mt === Infinity ? UI.common.unlimited : mt}, liczba dostępnych osób). {UI.feas.exactNote}
      </p>
      <table className="data-table">
        <thead>
          <tr>
            <th scope="col">{UI.feas.week}</th>
            <th scope="col">{UI.feas.workDays}</th>
            <th scope="col">{UI.feas.required}</th>
            <th scope="col">{UI.feas.places}</th>
            <th scope="col">{UI.feas.coverage}</th>
            <th scope="col">{UI.feas.deficit}</th>
            <th scope="col">{UI.feas.status}</th>
          </tr>
        </thead>
        <tbody>
          {report.weeks.map((w) => (
            <tr key={w.week.id} className={cls(!w.ok && 'bad-row')}>
              <th scope="row">{w.week.label}</th>
              <td>{w.week.workDays.length}</td>
              <td>{w.required}</td>
              <td>{w.places}</td>
              <td>{w.minCoverage}</td>
              <td>{w.deficit || (w.noSurplusShort ? `${w.noSurplusShort} (P5)` : 0)}</td>
              <td>{w.ok ? UI.feas.ok : UI.feas.bad}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Razem</th>
            <td>{ctx.workDays.length}</td>
            <td>{report.totalRequired}</td>
            <td>{report.totalPlaces}</td>
            <td>{report.weeks.reduce((s, w) => s + w.minCoverage, 0)}</td>
            <td>{report.totalDeficit}</td>
            <td>{report.feasible ? UI.feas.ok : UI.feas.bad}</td>
          </tr>
        </tfoot>
      </table>

      <h2>{UI.feas.dayTable}</h2>
      <table className="data-table compact">
        <thead>
          <tr>
            <th scope="col">{UI.feas.day}</th>
            <th scope="col">{UI.feas.available}</th>
            <th scope="col">{UI.feas.needed}</th>
            <th scope="col">{UI.feas.places}</th>
            <th scope="col">{UI.feas.status}</th>
          </tr>
        </thead>
        <tbody>
          {report.weeks.flatMap((w) =>
            w.days.map((d) => (
              <tr key={d.date} className={cls(!d.ok && 'bad-row')}>
                <th scope="row">{shortPL(d.date)}</th>
                <td>{d.available}</td>
                <td>{d.needed}</td>
                <td>{d.places}</td>
                <td>{d.ok ? UI.feas.ok : UI.feas.bad}</td>
              </tr>
            )),
          )}
        </tbody>
      </table>
    </section>
  );
}
