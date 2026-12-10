/** Data w formacie ISO 'RRRR-MM-DD' (bez strefy czasowej). */
export type ISODate = string;
export type OfficeId = 'A' | 'B';
export const OFFICES: OfficeId[] = ['A', 'B'];

/** Status przydzielany przez grafik w dniu roboczym, gdy pracownik jest dostępny. */
export type WorkStatus = 'BIURO_A' | 'BIURO_B' | 'ZDALNIE';
/** Status komórki siatki (z blokadami). */
export type CellStatus = WorkStatus | 'SWIETO' | 'WEEKEND' | 'NIEOBECNOSC' | 'NIEAKTYWNY';

export const officeStatus = (o: OfficeId): WorkStatus => (o === 'A' ? 'BIURO_A' : 'BIURO_B');
export const statusOffice = (s: CellStatus | undefined): OfficeId | null =>
  s === 'BIURO_A' ? 'A' : s === 'BIURO_B' ? 'B' : null;

export interface Employee {
  id: string;
  /** Oznaczenie umowne, np. „A”. */
  code: string;
  active: boolean;
  /** Wymiar: pon–pt, 8 h (stały w tej wersji, pole dla przyszłych rozszerzeń). */
  hoursPerDay: number;
}

export type PartialWeekRule = 'PROPORTIONAL' | 'PROPORTIONAL_DOWN' | 'RIGID';

export interface Rules {
  /** P1: minimalna obsada biura dziennie. */
  minStaff: Record<OfficeId, number>;
  /** P2: maksymalna pojemność biura dziennie; null = bez limitu. */
  maxStaff: Record<OfficeId, number | null>;
  /** P3: minimum dni w biurze w pełnym (5-dniowym) tygodniu. */
  minDaysFullWeek: number;
  /** P4: reguła dla tygodnia niepełnego. */
  partialWeekRule: PartialWeekRule;
  /** P5: czy wolno przydzielić więcej dni niż minimum (tylko gdy konieczne dla obsady). */
  allowSurplus: boolean;
  /** P6: czy zamiana może zepchnąć oddającego poniżej minimum. */
  allowSwapBelowMin: boolean;
  /** P7: czy zamiana wymaga zatwierdzenia administratora. */
  swapNeedsAdminApproval: boolean;
}

export type AbsenceKind = 'URLOP_WYPOCZYNKOWY' | 'URLOP_INNY' | 'DELEGACJA' | 'NIEPLANOWANA' | 'INNA';

export interface Absence {
  id: string;
  employeeId: string;
  from: ISODate;
  to: ISODate;
  kind: AbsenceKind;
  comment?: string;
}

/** assignments[employeeId][date] = status. Tylko dni robocze, w których pracownik jest dostępny. */
export type Assignments = Record<string, Record<ISODate, WorkStatus>>;
/** Komórki przypięte ręcznie przez administratora. */
export type Pins = Record<string, Record<ISODate, WorkStatus>>;

export interface CalendarOptions {
  /** Dodatkowe dni wolne (np. za święto w sobotę), traktowane jak święto. */
  extraDaysOff: ISODate[];
}

export type DayKind = 'WORK' | 'WEEKEND' | 'HOLIDAY';

export interface DayInfo {
  date: ISODate;
  /** 1 = poniedziałek … 7 = niedziela */
  dow: number;
  kind: DayKind;
  holidayName?: string;
  /** Poniedziałek tygodnia (ISO) – identyfikator tygodnia. */
  weekId: ISODate;
}

export interface WeekInfo {
  id: ISODate;
  /** Wszystkie dni tygodnia należące do miesiąca. */
  days: ISODate[];
  /** Dni robocze tygodnia w planowanym miesiącu. */
  workDays: ISODate[];
  label: string;
  isFull: boolean;
}

export interface Violation {
  rule: 'H1' | 'H2' | 'H3';
  date?: ISODate;
  weekId?: ISODate;
  employeeId?: string;
  office?: OfficeId;
  message: string;
}
