import { useState } from 'react';
import { isValidISO, longPL } from '../../domain/dates';
import { dowShort, monthName, UI } from '../../texts/pl';
import { Callout, cls } from '../common';
import { useStore } from '../store';

export function TeamView() {
  const st = useStore();
  const { state, ctx } = st;
  const [newCode, setNewCode] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [year, setYear] = useState(state.plan.year);
  const [month, setMonth] = useState(state.plan.month);
  const [extra, setExtra] = useState('');
  const codeOk = (c: string, selfId?: string) => c.trim().length >= 1 && c.trim().length <= 10 && !state.employees.some((e) => e.id !== selfId && e.code.toLowerCase() === c.trim().toLowerCase());

  const add = () => {
    if (!codeOk(newCode)) return setErr(UI.team.codeErr);
    setErr(null);
    st.update((s) => ({ ...s, employees: [...s.employees, { id: `e${newCode.trim()}-${Date.now().toString(36)}`, code: newCode.trim(), active: true, hoursPerDay: 8 }] }));
    setNewCode('');
  };
  const rename = (id: string, code: string) => {
    if (!codeOk(code, id)) return setErr(UI.team.codeErr);
    setErr(null);
    st.update((s) => ({ ...s, employees: s.employees.map((e) => (e.id === id ? { ...e, code: code.trim() } : e)) }));
  };

  return (
    <section aria-labelledby="team-title">
      <h1 id="team-title">{UI.team.title}</h1>
      {err && <Callout kind="err" title={err} />}
      <table className="data-table">
        <thead>
          <tr>
            <th scope="col">{UI.team.code}</th>
            <th scope="col">{UI.team.hours}</th>
            <th scope="col">{UI.team.active}</th>
            <th scope="col">
              <span className="sr-only">Akcje</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {state.employees.map((e) => (
            <tr key={e.id} className={e.active ? '' : 'inactive'}>
              <td>
                <input aria-label={`${UI.team.code} ${e.code}`} defaultValue={e.code} size={6} onBlur={(ev) => ev.target.value !== e.code && rename(e.id, ev.target.value)} />
              </td>
              <td>{UI.team.hoursVal}</td>
              <td>{e.active ? UI.common.yes : UI.common.no}</td>
              <td>
                <button type="button" className="btn btn-small" onClick={() => st.update((s) => ({ ...s, employees: s.employees.map((x) => (x.id === e.id ? { ...x, active: !x.active } : x)) }))}>
                  {e.active ? UI.team.deactivate : UI.team.activate}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <form
        className="form-row"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <label>
          {UI.team.newCode}
          <input value={newCode} onChange={(e) => setNewCode(e.target.value)} maxLength={10} size={8} />
        </label>
        <button type="submit" className="btn">
          {UI.team.add}
        </button>
      </form>

      <h2>{UI.team.month}</h2>
      <p className="muted">{UI.team.monthNote}</p>
      <form
        className="form-row"
        onSubmit={(e) => {
          e.preventDefault();
          if (year >= 2000 && year <= 2100 && month >= 1 && month <= 12) st.update((s) => ({ ...s, plan: { year, month } }));
        }}
      >
        <label>
          {UI.team.year}
          <input type="number" min={2000} max={2100} value={year} onChange={(e) => setYear(Number(e.target.value))} />
        </label>
        <label>
          {UI.team.monthLbl}
          <select value={month} onChange={(e) => setMonth(Number(e.target.value))}>
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                {monthName(i + 1)}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="btn">
          {UI.team.setMonth}
        </button>
      </form>

      <h2>
        {UI.team.calendar}: {monthName(state.plan.month)} {state.plan.year} ({UI.team.workDays(ctx.workDays.length)})
      </h2>
      <ol className="cal">
        {ctx.days.map((d) => (
          <li key={d.date} className={cls('cal-day', `k-${d.kind}`)}>
            <strong>{Number(d.date.slice(8))}</strong> {dowShort(d.dow)}
            <br />
            <small>{d.kind === 'WORK' ? 'roboczy' : d.kind === 'WEEKEND' ? 'weekend' : `święto: ${d.holidayName}`}</small>
          </li>
        ))}
      </ol>
      <h3>{UI.team.extra}</h3>
      <form
        className="form-row"
        onSubmit={(e) => {
          e.preventDefault();
          if (isValidISO(extra)) st.update((s) => ({ ...s, calendar: { extraDaysOff: [...new Set([...s.calendar.extraDaysOff, extra])].sort() } }));
          setExtra('');
        }}
      >
        <input type="date" value={extra} onChange={(e) => setExtra(e.target.value)} aria-label={UI.team.extra} />
        <button type="submit" className="btn">
          {UI.team.addExtra}
        </button>
      </form>
      <ul>
        {state.calendar.extraDaysOff.map((d) => (
          <li key={d}>
            {longPL(d)}{' '}
            <button type="button" className="btn btn-small" onClick={() => st.update((s) => ({ ...s, calendar: { extraDaysOff: s.calendar.extraDaysOff.filter((x) => x !== d) } }))}>
              {UI.common.remove}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
