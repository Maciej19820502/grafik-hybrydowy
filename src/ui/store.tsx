import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { demoState } from '../data/demo';
import { importState } from '../data/importExport';
import { LocalStorageRepository, type StateRepository } from '../data/repository';
import { initialState, type AppState } from '../data/state';
import { buildContext, type PlanContext } from '../domain/context';
import { todayISO } from '../domain/dates';
import { analyzeFeasibility, type FeasibilityReport } from '../domain/feasibility';
import { generateSchedule } from '../domain/generator';
import { proposeRepair, type RepairProposal } from '../domain/repair';
import { cancelSwapsForAbsences, expireSwaps, type SwapEnv, type SwapResult } from '../domain/swaps';
import type { Absence, Assignments, ISODate, Rules, WorkStatus } from '../domain/types';
import { validateSchedule } from '../domain/validator';
import { UI } from '../texts/pl';

export interface Flash {
  kind: 'ok' | 'warn' | 'err';
  text: string;
}

export type View = 'grid' | 'feasibility' | 'rules' | 'absences' | 'swaps' | 'day' | 'team' | 'data' | 'myMonth' | 'inbox';

const ctxFor = (s: AppState, absences = s.absences, rules = s.rules): PlanContext =>
  buildContext({ ...s.plan, employees: s.employees, rules, absences, calendar: s.calendar, pins: s.pins });

const nowIso = () => new Date().toISOString();

function useStoreImpl(repo: StateRepository) {
  const [boot] = useState(() => repo.load());
  const [state, setState] = useState<AppState>(() => {
    const s = boot.state ?? initialState();
    return { ...s, swaps: expireSwaps(s.swaps, todayISO(), nowIso()) };
  });
  const [storageError, setStorageError] = useState<string | null>(boot.error ?? null);
  const [flash, setFlash] = useState<Flash | null>(null);
  const [view, setView] = useState<View>(state.actingAs === 'ADMIN' ? 'grid' : 'myMonth');
  /** Raport niewykonalności po próbie generowania (moduł D). */
  const [blockedReport, setBlockedReport] = useState<boolean>(false);

  useEffect(() => {
    const r = repo.save(state);
    setStorageError(r.ok ? (boot.error && !boot.state ? boot.error : null) : r.error);
  }, [state, repo, boot]);

  const ctx = useMemo(() => ctxFor(state), [state]);
  const assignments: Assignments | null =
    state.schedule && state.schedule.year === state.plan.year && state.schedule.month === state.plan.month ? state.schedule.assignments : null;
  const violations = useMemo(() => (assignments ? validateSchedule(ctx, assignments) : []), [ctx, assignments]);
  const report: FeasibilityReport = useMemo(() => analyzeFeasibility(ctx, state.seed), [ctx, state.seed]);

  const update = useCallback((fn: (s: AppState) => AppState) => setState((s) => fn(s)), []);

  /** Generowanie z kontrolą wykonalności. Zwraca true, gdy grafik ułożono. */
  const generate = useCallback(
    (opts: { seed?: number; bestEffort?: boolean; rules?: Rules } = {}) => {
      const s = state;
      const rules = opts.rules ?? s.rules;
      const seed = opts.seed ?? s.seed;
      const c = ctxFor(s, s.absences, rules);
      const res = generateSchedule(c, seed);
      if (!res.feasible && !opts.bestEffort) {
        if (opts.rules) setState({ ...s, rules });
        setBlockedReport(true);
        setView('feasibility');
        setFlash({ kind: 'err', text: UI.grid.infeasibleTitle });
        return false;
      }
      setState({
        ...s,
        rules,
        seed,
        schedule: { ...s.plan, assignments: res.assignments, seed, generatedAt: nowIso(), bestEffort: !res.feasible },
      });
      setBlockedReport(false);
      return true;
    },
    [state],
  );

  const setCell = useCallback((empId: string, date: ISODate, status: WorkStatus, pin: boolean) => {
    setState((s) => {
      const pins = structuredClone(s.pins);
      if (pin) (pins[empId] ??= {})[date] = status;
      else if (pins[empId]) delete pins[empId][date];
      let schedule = s.schedule;
      if (schedule && schedule.year === s.plan.year && schedule.month === s.plan.month) {
        const a = structuredClone(schedule.assignments);
        (a[empId] ??= {})[date] = status;
        schedule = { ...schedule, assignments: a };
      }
      return { ...s, pins, schedule };
    });
  }, []);

  /** Nowe nieobecności: propozycja naprawy (lub null, gdy brak grafiku). */
  const previewAbsences = useCallback(
    (absences: Absence[]): RepairProposal | null => {
      if (!assignments) return null;
      return proposeRepair(ctx, ctxFor(state, absences), assignments, undefined, state.seed);
    },
    [assignments, ctx, state],
  );

  const commitAbsences = useCallback(
    (absences: Absence[], newAssignments: Assignments | null, bestEffort = false) => {
      setState((s) => {
        const c = ctxFor(s, absences);
        const sw = cancelSwapsForAbsences(c, s.swaps, s.notices, nowIso());
        let schedule = s.schedule;
        if (schedule && newAssignments) schedule = { ...schedule, assignments: newAssignments, bestEffort: schedule.bestEffort || bestEffort };
        else if (schedule) {
          // bez naprawy: usuń przydziały z dni, w których pracownik jest teraz nieobecny
          const a = structuredClone(schedule.assignments);
          for (const [e, byDay] of Object.entries(a)) for (const d of Object.keys(byDay)) if (c.dayMap.has(d) && !c.isAvailable(e, d)) delete byDay[d];
          schedule = { ...schedule, assignments: a };
        }
        return { ...s, absences, schedule, swaps: sw.swaps, notices: sw.notices };
      });
    },
    [],
  );

  const swapEnv = useCallback(
    (): SwapEnv => ({ ctx, assignments: assignments ?? {}, today: todayISO(), swaps: state.swaps }),
    [ctx, assignments, state.swaps],
  );

  const applySwapResult = useCallback((r: SwapResult) => {
    const st = r.state;
    if (!st) return;
    setState((s) => ({
      ...s,
      swaps: st.swaps,
      notices: st.notices,
      schedule: s.schedule ? { ...s.schedule, assignments: st.assignments } : s.schedule,
    }));
  }, []);

  const loadDemo = useCallback(() => {
    setState(demoState());
    setBlockedReport(false);
  }, []);
  const clearAll = useCallback(() => {
    repo.clear();
    setState(initialState());
    setBlockedReport(false);
  }, [repo]);
  const importJson = useCallback((text: string) => {
    const r = importState(text);
    if (r.ok) {
      setState(r.state);
      setBlockedReport(false);
    }
    return r;
  }, []);

  return {
    state,
    update,
    ctx,
    assignments,
    violations,
    report,
    flash,
    setFlash,
    storageError,
    view,
    setView,
    blockedReport,
    setBlockedReport,
    generate,
    setCell,
    previewAbsences,
    commitAbsences,
    swapEnv,
    applySwapResult,
    loadDemo,
    clearAll,
    importJson,
    nowIso,
  };
}

export type Store = ReturnType<typeof useStoreImpl>;
const StoreCtx = createContext<Store | null>(null);

export function StoreProvider({ children, repo }: { children: ReactNode; repo?: StateRepository }) {
  const [r] = useState(() => repo ?? new LocalStorageRepository());
  const store = useStoreImpl(r);
  return <StoreCtx.Provider value={store}>{children}</StoreCtx.Provider>;
}

export function useStore(): Store {
  const s = useContext(StoreCtx);
  if (!s) throw new Error('StoreProvider missing');
  return s;
}
