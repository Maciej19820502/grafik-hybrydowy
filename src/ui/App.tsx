import { UI } from '../texts/pl';
import { Callout, cls, FlashBar } from './common';
import { useStore, type View } from './store';
import { AbsencesView } from './views/AbsencesView';
import { DataView } from './views/DataView';
import { DayView } from './views/DayView';
import { EmployeeInbox, EmployeeMonth } from './views/EmployeeView';
import { FeasibilityView } from './views/FeasibilityView';
import { GridView } from './views/GridView';
import { RulesView } from './views/RulesView';
import { SwapsAdminView } from './views/SwapsAdminView';
import { TeamView } from './views/TeamView';

const ADMIN_VIEWS: View[] = ['grid', 'feasibility', 'rules', 'absences', 'swaps', 'day', 'team', 'data'];
const EMP_VIEWS: View[] = ['myMonth', 'inbox', 'day'];

export function App() {
  const st = useStore();
  const { state } = st;
  const isAdmin = state.actingAs === 'ADMIN';
  const views = isAdmin ? ADMIN_VIEWS : EMP_VIEWS;
  const view = views.includes(st.view) ? st.view : views[0];
  const me = state.actingAs;
  const unread = state.notices.filter((n) => n.employeeId === me && !n.read).length + state.swaps.filter((s) => s.toId === me && s.status === 'OCZEKUJE').length;
  const adminWaiting = state.swaps.filter((s) => s.status === 'CZEKA_NA_ADMINA').length;

  const switchRole = (v: string) => {
    st.update((s) => ({ ...s, actingAs: v }));
    st.setView(v === 'ADMIN' ? 'grid' : 'myMonth');
    st.setFlash(null);
  };

  return (
    <div className="app">
      <a className="skip" href="#main">
        Przejdź do treści
      </a>
      <header className="app-header no-print">
        <div className="brand">
          <span className="brand-title">{UI.appTitle}</span>
          <span className="demo-badge" role="note">
            {UI.demoBadge}
          </span>
        </div>
        <label className="role">
          {UI.actingAs}{' '}
          <select value={state.actingAs} onChange={(e) => switchRole(e.target.value)} data-testid="role">
            <option value="ADMIN">{UI.admin}</option>
            {state.employees
              .filter((e) => e.active)
              .map((e) => (
                <option key={e.id} value={e.id}>
                  {UI.employee(e.code)}
                </option>
              ))}
          </select>
        </label>
      </header>
      <nav className="tabs no-print" aria-label="Sekcje">
        {views.map((v) => (
          <button key={v} type="button" className={cls('tab', v === view && 'active')} aria-current={v === view ? 'page' : undefined} onClick={() => { st.setView(v); st.setFlash(null); }}>
            {UI.nav[v]}
            {v === 'inbox' && unread > 0 && <span className="badge" aria-label={`${unread} nowych`}>{unread}</span>}
            {v === 'swaps' && adminWaiting > 0 && <span className="badge" aria-label={`${adminWaiting} do zatwierdzenia`}>{adminWaiting}</span>}
            {v === 'feasibility' && !st.report.feasible && <span className="badge badge-bad" aria-label="niewykonalny">!</span>}
          </button>
        ))}
      </nav>
      <main id="main" tabIndex={-1}>
        {st.storageError && <Callout kind="warn" title={UI.storage}>{st.storageError}</Callout>}
        <FlashBar flash={st.flash} onClose={() => st.setFlash(null)} />
        {view === 'grid' && <GridView />}
        {view === 'feasibility' && <FeasibilityView />}
        {view === 'rules' && <RulesView key={JSON.stringify(state.rules)} />}
        {view === 'absences' && <AbsencesView />}
        {view === 'swaps' && <SwapsAdminView />}
        {view === 'day' && <DayView />}
        {view === 'team' && <TeamView />}
        {view === 'data' && <DataView />}
        {view === 'myMonth' && <EmployeeMonth />}
        {view === 'inbox' && <EmployeeInbox />}
      </main>
    </div>
  );
}
