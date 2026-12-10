# Architektura

## Struktura kodu

```
src/
  domain/              CZYSTA LOGIKA (bez React, bez localStorage) – do przeniesienia na backend 1:1
    types.ts           typy domenowe (Employee, Rules, Absence, Assignments, Pins, Violation…)
    dates.ts           daty ISO bez stref czasowych
    holidays.ts        polskie święta dla dowolnego roku (Wielkanoc, święta ruchome, Wigilia od 2025)
    calendar.ts        dni miesiąca, tygodnie pon–nd, dni robocze
    rules.ts           P1–P7, P4 (3 warianty), kontrola spójności
    context.ts         PlanContext: kalendarz + dostępność + wymagane minimum na tydzień
    mcf.ts             przepływ o minimalnym koszcie (successive shortest paths, SPFA)
    weekModel.ts       model sieci jednego tygodnia (H1, H2, S1–S5, przypięcia, tryb naprawy)
    generator.ts       generowanie miesiąca, tryb naprawy wybranych tygodni
    validator.ts       NIEZALEŻNY walidator H1–H3
    feasibility.ts     bilans tygodni i dni, test dokładny, propozycje zmian parametrów
    absences.ts        walidacja nieobecności
    repair.ts          naprawa minimalna + lista zmian (diff)
    swaps.ts           zamiany: kandydaci, walidacja, przepływ statusów, powiadomienia
    schedule.ts        status komórki (z blokadami)
    stats.ts           wskaźniki
    rng.ts             deterministyczny generator losowy (ziarno wariantu)
  data/
    state.ts           AppState – cały stan aplikacji (JSON, schemaVersion)
    repository.ts      StateRepository + LocalStorageRepository + MemoryRepository
    importExport.ts    eksport/import JSON z walidacją
    demo.ts            dane demonstracyjne
  texts/pl.ts          WSZYSTKIE teksty (UI i komunikaty logiki)
  ui/                  React: store.tsx (stan + akcje), App.tsx, views/*, exportXlsx.ts, styles.css
tests/unit             Vitest (66 testów, w tym fast-check na 200 losowych zestawach)
tests/e2e              Playwright (Edge, plik z dysku file://, tryb offline)
scripts/               generator tabeli do raportu decyzyjnego
```

## Silnik (szczegóły w DECYZJE.md D-02)

Dla każdego tygodnia budowana jest sieć przepływowa:

```
źródło → pracownik e ─(1)→ komórka (e, d) ─(1)→ biuro X w dniu d → dzień d → ujście
          [minimum: koszt −10⁹]                 [minimum P1_X: koszt −10⁹]
          [nadwyżka: koszt 10⁵ + sprawiedliwość] [kolejne osoby: koszt wypukły (S2)]
                                                 [pojemność P2_X: limit krawędzi]
                                                                         [kolejne osoby w dniu: koszt wypukły]
```

Węzeł komórki (e, d) z przepustowością 1 gwarantuje, że pracownik jest w danym dniu w najwyżej jednym biurze.
Wynik jest dokładny: jeśli grafik spełniający H1–H3 istnieje, zostanie znaleziony. Jeśli nie istnieje,
niespełnione jednostki „obowiązkowe” wskazują niedobór. Tryb naprawy to ta sama sieć z nagrodą za zachowanie
obecnej komórki i karą za zmianę.

## Model danych (AppState)

| Pole | Opis | Docelowa tabela w backendzie |
|---|---|---|
| `plan` | rok i miesiąc planowania | `plans` |
| `employees[]` | id, oznaczenie, aktywny, wymiar | `employees` |
| `rules` | P1–P7 | `rule_sets` (z historią wersji) |
| `savedRules` | parametry zapamiętane przed scenariuszem „dokładnie 3” | (tylko UI) |
| `absences[]` | pracownik, od, do, rodzaj, komentarz | `absences` |
| `calendar.extraDaysOff[]` | dodatkowe dni wolne | `company_days_off` |
| `pins` | przypięte komórki administratora | `schedule_cells.pinned` |
| `schedule` | assignments[pracownik][data] = BIURO_A / BIURO_B / ZDALNIE, ziarno, znacznik „roboczy” | `schedules` + `schedule_cells` |
| `swaps[]` | propozycje zamian z historią zdarzeń | `swap_requests` + `swap_events` |
| `notices[]` | powiadomienia dla pracowników | `notifications` (+ e-mail) |
| `actingAs` | przełącznik roli (tryb demo) | zastąpione logowaniem |

Blokady (weekend, święto, nieobecność) **nie są zapisywane** w grafiku, tylko wyliczane
(`schedule.ts / cellStatus`). Jedno źródło prawdy: kalendarz i lista nieobecności.

## Miejsce podpięcia backendu (np. Supabase)

1. Nowa implementacja `StateRepository` (`src/data/repository.ts`), np. `SupabaseRepository`. W pierwszym kroku
   może zapisywać cały `AppState` jako dokument JSONB, potem rozbić go na tabele z modelu powyżej.
2. Logika z `src/domain` działa bez zmian po stronie serwera (Edge Function / Node). Szczególnie walidacja zamian
   (`checkSwap`) i naprawa (`proposeRepair`) **muszą** wtedy działać po stronie serwera, a nie tylko w przeglądarce.
3. `actingAs` zastępuje tożsamość z logowania, a uprawnienia (administrator / pracownik) obsługują
   reguły RLS w bazie.
4. Powiadomienia: `notices` zapisywane w tabeli, wysyłka e-mail przez wyzwalacz w bazie.

## Budowanie i testy

| Polecenie | Co robi |
|---|---|
| `npm install` | instalacja zależności (jednorazowo) |
| `npm test` | testy jednostkowe (Vitest) |
| `npm run typecheck` | kontrola typów TypeScript |
| `npm run build` | `dist/grafik-hybrydowy.html` (jeden plik, wszystko w środku) + `dist/index.html` (Netlify) |
| `npm run test:e2e` | testy E2E w Microsoft Edge na zbudowanym pliku (wymaga `npm run build`) |
| `npm run decision-report` | przelicza tabelę wariantów do raportu decyzyjnego |
| `npm run dev` | serwer deweloperski Vite |

Netlify: `netlify.toml` (polecenie `npm run build`, katalog `dist`).
