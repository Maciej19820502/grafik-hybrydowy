import { longPL } from '../../domain/dates';
import { adminDecideSwap } from '../../domain/swaps';
import { UI } from '../../texts/pl';
import { useStore } from '../store';

const fmtTime = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString('pl-PL', { dateStyle: 'short', timeStyle: 'short' });
};

export function SwapsAdminView() {
  const st = useStore();
  const { state, ctx } = st;
  const code = (id: string) => (id === 'ADMIN' ? 'administrator' : id === 'SYSTEM' ? 'system' : (ctx.employees.find((e) => e.id === id)?.code ?? '?'));
  const waiting = state.swaps.filter((s) => s.status === 'CZEKA_NA_ADMINA');
  const decide = (id: string, approve: boolean) => {
    const r = adminDecideSwap(st.swapEnv(), state.notices, id, approve, st.nowIso());
    st.applySwapResult(r);
    st.setFlash(r.ok ? { kind: 'ok', text: approve ? UI.swaps.approve + ': OK' : UI.swaps.reject + ': OK' } : { kind: 'err', text: r.errors.join(' ') });
  };
  return (
    <section aria-labelledby="swaps-title">
      <h1 id="swaps-title">{UI.swaps.title}</h1>
      {!state.rules.swapNeedsAdminApproval && <p className="muted">P7 = NIE: zamiany nie wymagają zatwierdzenia. Wystarczy zgoda obu pracowników.</p>}
      {waiting.length > 0 && (
        <>
          <h2>{UI.swaps.waitingAdmin}</h2>
          <ul className="cards">
            {waiting.map((s) => (
              <li key={s.id} className="card">
                {longPL(s.date)}: {code(s.fromId)} oddaje biuro {s.office} → {code(s.toId)}
                <div className="actions">
                  <button type="button" className="btn btn-primary btn-small" onClick={() => decide(s.id, true)}>
                    {UI.swaps.approve}
                  </button>
                  <button type="button" className="btn btn-small btn-danger" onClick={() => decide(s.id, false)}>
                    {UI.swaps.reject}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      <h2>{UI.swaps.history}</h2>
      {state.swaps.length === 0 ? (
        <p>{UI.swaps.none}</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">{UI.swaps.date}</th>
              <th scope="col">{UI.swaps.from}</th>
              <th scope="col">{UI.swaps.to}</th>
              <th scope="col">{UI.swaps.office}</th>
              <th scope="col">{UI.swaps.status}</th>
              <th scope="col">{UI.swaps.events}</th>
            </tr>
          </thead>
          <tbody>
            {[...state.swaps].reverse().map((s) => (
              <tr key={s.id}>
                <th scope="row">{longPL(s.date)}</th>
                <td>{code(s.fromId)}</td>
                <td>{code(s.toId)}</td>
                <td>{s.office}</td>
                <td>{UI.swaps.statusLabel[s.status]}</td>
                <td>
                  <ol className="events">
                    {s.history.map((h, i) => (
                      <li key={i}>
                        {fmtTime(h.at)}: {UI.swaps.statusLabel[h.status]} ({code(h.by)}){h.note ? `: ${h.note}` : ''}
                      </li>
                    ))}
                  </ol>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
