/**
 * WSZYSTKIE teksty aplikacji (interfejs i komunikaty logiki) w jednym miejscu.
 * Język: polski. Funkcje przyjmują liczby/daty i zwracają gotowe zdania.
 */
import type { AbsenceKind, CellStatus, PartialWeekRule } from '../domain/types';

export const STATUS_LABEL: Record<CellStatus, string> = {
  BIURO_A: 'Biuro A',
  BIURO_B: 'Biuro B',
  ZDALNIE: 'Zdalnie',
  SWIETO: 'Święto',
  WEEKEND: 'Weekend',
  NIEOBECNOSC: 'Nieobecność',
  NIEAKTYWNY: 'Nieaktywny',
};
export const STATUS_SHORT: Record<CellStatus, string> = {
  BIURO_A: 'A',
  BIURO_B: 'B',
  ZDALNIE: 'Z',
  SWIETO: '–',
  WEEKEND: '',
  NIEOBECNOSC: 'U/N',
  NIEAKTYWNY: '',
};

export const ABSENCE_KIND: Record<AbsenceKind, string> = {
  URLOP_WYPOCZYNKOWY: 'Urlop wypoczynkowy',
  URLOP_INNY: 'Urlop inny',
  DELEGACJA: 'Delegacja',
  NIEPLANOWANA: 'Nieobecność nieplanowana',
  INNA: 'Inna',
};

export const P4_LABEL: Record<PartialWeekRule, string> = {
  PROPORTIONAL: 'Proporcjonalny (zaokrąglenie matematyczne)',
  PROPORTIONAL_DOWN: 'Proporcjonalny w dół',
  RIGID: 'Sztywny',
};
export const P4_DESC: Record<PartialWeekRule, string> = {
  PROPORTIONAL: 'wymagane = min(P3, zaokrąglenie(P3 × D / 5)). Tydzień 4-dniowy → 2 dni w biurze.',
  PROPORTIONAL_DOWN: 'wymagane = zaokrąglenie w dół(P3 × D / 5). Tydzień 3-dniowy → 1 dzień w biurze.',
  RIGID: 'wymagane = min(P3, D). Tydzień 4-dniowy → nadal 3 dni w biurze.',
};

const MONTHS = ['styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień'];
const DOW = ['', 'pon', 'wt', 'śr', 'czw', 'pt', 'sob', 'nd'];
export const monthName = (m: number) => MONTHS[m - 1];
export const dowShort = (d: number) => DOW[d];

/** Odmiana: 1 osoba, 2 osoby, 5 osób */
export function plural(n: number, one: string, few: string, many: string) {
  if (n === 1) return one;
  const n10 = n % 10, n100 = n % 100;
  if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return few;
  return many;
}
export const osob = (n: number) => `${n} ${plural(n, 'osoba', 'osoby', 'osób')}`;
export const dni = (n: number) => `${n} ${n === 1 ? 'dzień' : 'dni'}`;
export const miejsc = (n: number) => `${n} ${plural(n, 'miejsce', 'miejsca', 'miejsc')}`;

/** Komunikaty logiki domenowej. */
export const MSG = {
  h1Below: (office: string, date: string, got: number, min: number) =>
    `Biuro ${office}, ${date}: w biurze ${osob(got)}, a minimum to ${min}. Dodaj osoby do biura ${office} w tym dniu albo zmniejsz minimalną obsadę.`,
  h1Above: (office: string, date: string, got: number, max: number) =>
    `Biuro ${office}, ${date}: w biurze ${osob(got)}, a pojemność to ${max}. Przenieś część osób do drugiego biura lub na pracę zdalną.`,
  h2: (emp: string, week: string, got: number, req: number) =>
    `Pracownik ${emp}, tydzień ${week}: ${dni(got)} w biurze, a wymagane ${req}. Dodaj dzień w biurze albo zmień regułę tygodnia.`,
  h3: (emp: string, date: string, why: string) =>
    `Pracownik ${emp}, ${date}: przydział do biura w dniu, w którym ${why}. Ustaw ten dzień jako wolny.`,
  h3Why: { WEEKEND: 'jest weekend', HOLIDAY: 'jest święto', ABSENT: 'pracownik jest nieobecny', INACTIVE: 'pracownik jest nieaktywny' },
  weekDeficit: (week: string, req: number, places: number) =>
    `Tydzień ${week}: potrzeba ${req} dni w biurze, a dostępnych jest tylko ${miejsc(places)}. Brakuje ${req - places}.`,
  dayShort: (date: string, avail: number, need: number) =>
    `W dniu ${date} dostępnych jest ${osob(avail)}, a potrzeba co najmniej ${need} (minimalna obsada obu biur).`,
  noSurplusShort: (week: string, req: number, need: number) =>
    `Tydzień ${week}: pracownicy muszą być w biurze łącznie ${req} dni, a do minimalnej obsady potrzeba ${need}. Nadwyżka jest wyłączona (P5 = NIE), więc obsady nie da się zapewnić.`,
  structural: (week: string) =>
    `Tydzień ${week}: sumy się zgadzają, ale nie da się dopasować konkretnych osób do konkretnych dni (np. przez nieobecności skupione w kilku dniach).`,
  empCannot: (emp: string, week: string, req: number, got: number) =>
    `Pracownik ${emp}, tydzień ${week}: wymagane ${req}, da się przydzielić tylko ${got}.`,
  officeCannot: (office: string, date: string, min: number, got: number) =>
    `Biuro ${office}, ${date}: minimum ${min}, da się obsadzić tylko ${got}.`,
  pinNotAvailable: (emp: string, date: string) =>
    `Przypięta komórka ${emp}, ${date} wypada w dniu wolnym lub nieobecności. Usuń przypięcie.`,
  pinOverCap: (office: string, date: string) =>
    `Biuro ${office}, ${date}: przypiętych osób jest więcej niż pojemność biura. Usuń część przypięć.`,
  suggestCapacity: (k: number, fullPlaces: number, fullReq: number) =>
    `Zwiększ pojemność każdego biura do ${k} os. W pełnym tygodniu będzie wtedy ${fullPlaces} miejsc na ${fullReq} potrzebnych.`,
  suggestCapacityNoFull: (k: number) => `Zwiększ pojemność każdego biura do ${k} os.`,
  suggestUnlimited: 'Usuń limit pojemności biur (bez limitu). Ogranicza wtedy tylko liczba dostępnych pracowników.',
  suggestP3: (k: number, req: number, places: number) =>
    `Zmniejsz minimum dni w biurze w pełnym tygodniu do ${k}. W pełnym tygodniu będzie wtedy potrzeba ${req} dni na ${places} miejsc.`,
  suggestP4: (label: string) => `Zmień regułę tygodni niepełnych na „${label}”.`,
  suggestMinStaff: (k: number) =>
    `Zmniejsz minimalną obsadę każdego biura do ${k} os. (dotyczy dni z dużą liczbą nieobecności).`,
  suggestSurplus: 'Pozwól przydzielać więcej dni w biurze niż minimum, gdy jest to potrzebne do obsady (P5 = TAK).',
  // zamiany
  swapNotOffice: 'Proponujący nie ma tego dnia przydziału do biura.',
  swapNotRemote: 'ma tego dnia już biuro',
  swapAbsent: 'jest nieobecny w tym dniu',
  swapSelf: 'to Ty',
  swapInactive: 'jest nieaktywny',
  swapPinned: 'ma komórkę przypiętą przez administratora',
  swapPast: 'Ten dzień już minął. Zamiany dotyczą tylko dni przyszłych.',
  swapNotWorkday: 'To nie jest dzień roboczy.',
  swapMyPinned: 'Twoja komórka w tym dniu jest przypięta przez administratora. Poproś administratora o zmianę.',
  swapBelowMin: (got: number, week: string, req: number) =>
    `Po zamianie miałbyś ${dni(got)} w biurze w tygodniu ${week}, a wymagane są ${req}.`,
  swapDuplicate: 'Masz już oczekującą propozycję na ten dzień. Wycofaj ją, zanim wyślesz nową.',
  swapChanged: 'Grafik zmienił się od wysłania propozycji, więc zamiana jest już nieaktualna:',
  swapCancelledAbsence: (emp: string, date: string) =>
    `Propozycja zamiany na ${date} została anulowana, bo dla pracownika ${emp} dodano nieobecność w tym dniu.`,
};
