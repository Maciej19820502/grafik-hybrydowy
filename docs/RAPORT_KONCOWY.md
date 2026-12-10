# Raport końcowy: prototyp „Grafik pracy hybrydowej”

## 1. Podsumowanie dla laika

1. Aplikacja sama układa grafik na styczeń 2027: kto którego dnia pracuje w biurze A, w biurze B, a kto zdalnie.
   Przy obecnych zasadach grafik spełnia wszystkie reguły (0 naruszeń).
2. Najpierw sprawdza, czy przy danych zasadach grafik **w ogóle da się ułożyć**. Jeśli nie, pokazuje dlaczego
   (np. „brakuje 15 miejsc w tygodniu”) i proponuje konkretne zmiany, każdą wcześniej sprawdzoną.
3. Udowadnia liczbami, że „dokładnie 3 osoby w biurze” i „każdy 3 dni w biurze” wykluczają się: 30 miejsc na 45 potrzebnych.
4. Administrator wpisuje urlopy i inne nieobecności, a aplikacja proponuje najmniejszą możliwą poprawkę grafiku
   do akceptacji. Pracownicy mogą zamieniać się dniami w biurze w granicach reguł.
5. To jeden plik HTML: otwiera się dwuklikiem, działa bez internetu i bez instalacji, eksportuje do Excela,
   do druku i do pliku kopii.

## 2. Jak otworzyć aplikację

1. Otwórz folder `C:\test1012\dist`.
2. Kliknij dwukrotnie `grafik-hybrydowy.html` (otworzy się w Edge lub Chrome).
3. Zakładka „Dane i eksport”, potem „Wczytaj dane demo”, potem „Grafik miesiąca” i „Wygeneruj grafik”.

Pełna instrukcja krok po kroku: [START_TUTAJ.md](../START_TUTAJ.md).

## 3. Przyjęte wartości parametrów (odpowiedzi na 3 pytania startowe)

| Pytanie | Odpowiedź | Ustawienie |
|---|---|---|
| a) Pojemność biura | „nie ma ograniczeń, ma być nie mniej niż 3 w jednym biurze” | P1 = 3 (A i B), **P2 = bez limitu** |
| b) Tydzień ze świętem lub urlopem | proporcjonalnie (domyślnie) | P4 = proporcjonalny: 4 dni robocze dają 2 dni w biurze |
| c) Zamiana poniżej minimum | nie (domyślnie) | P6 = NIE |
| (bez pytania) | wartości domyślne z wymagań | P3 = 3, P5 = TAK, P7 = NIE |

## 4. Wynik dla stycznia 2027 (parametry jak wyżej)

**Wykonalność:** wykonalny we wszystkich tygodniach. Walidator: **0 naruszeń**.

| Tydzień | Dni robocze | Wymagane na osobę | Osób w biurach dziennie | Obsada A / B |
|---|---|---|---|---|
| 4–8.01 (święto 6.01) | 4 | 2 | 7–8 (razem 30) | 3–4 / 3–4 |
| 11–15.01 | 5 | 3 | 9 | 4–5 / 4–5 |
| 18–22.01 | 5 | 3 | 9 | 4–5 / 4–5 |
| 25–29.01 | 5 | 3 | 9 | 4–5 / 4–5 |

**Dni w biurze na pracownika (bez nieobecności):** każdy z 15 pracowników ma **11 dni w biurze** na 19 dni
roboczych (2 + 3 + 3 + 3). Łącznie 165 dni, średnio 8,7 osoby w biurach dziennie (4,3 na biuro).

**Z danymi demo** (C urlop 11–15.01, H urlop 20–22.01, M delegacja 7.01, K urlop 25–29.01): 157 dni łącznie.
C i K mają po 8 dni (tydzień urlopu daje wymagane 0), H 9 dni (tydzień z 2 dniami roboczymi daje wymagane 1),
pozostali, w tym M, po 11. Obsada nadal ≥ 3 w każdym biurze każdego dnia.

## 5. Samoocena

### Kryteria akceptacji

| # | Kryterium | Status | Dowód |
|---|---|---|---|
| 1 | Moduły A–H zrealizowane; przypadki 1–15 przechodzą | **SPEŁNIONY** (z uwagą do przyp. 14) | 66 testów Vitest + 25 E2E (niżej) |
| 2 | Domyślne parametry: 0 naruszeń | **SPEŁNIONY** | `generator.test.ts` „Przypadek 2”; E2E „dane demo → 0 naruszeń”; zrzut `docs/zrzuty/02-grafik.png` |
| 3 | Scenariusz „dokładnie 3”: liczby z przypadku 3 | **SPEŁNIONY** | `feasibility.test.ts` (24/30 i 30/45, niedobory 6 i 15); E2E „Przypadek 3 w UI” |
| 4 | Plik HTML działa po dwukliku bez instalacji i internetu | **SPEŁNIONY** | E2E na `file://` w trybie offline, w Edge i Chrome, 0 żądań sieciowych; jeden plik ~650 KB |
| 5 | Dokumentacja kompletna z raportem decyzyjnym | **SPEŁNIONY** | START_TUTAJ, REGULY, RAPORT_DECYZYJNY (+ TABELA_WARIANTOW), ARCHITEKTURA, DECYZJE, POSTEP, SWIETA, BILANS |

### Przypadki testowe

| # | Przypadek | Status | Dowód |
|---|---|---|---|
| 1 | Święta 2026–2028, 19 dni roboczych | SPEŁNIONY | `calendar.test.ts` |
| 2 | Domyślne: 3 dni / 9 osób / tydzień 1 po 2 dni | SPEŁNIONY | `generator.test.ts` |
| 3 | „Dokładnie 3”: 30/45 i 24/30 | SPEŁNIONY | `feasibility.test.ts`, E2E |
| 4 | Sztywny P4: P2 = 6 wykonalny (48), P2 = 5 nie (40) | SPEŁNIONY | `feasibility.test.ts` |
| 5 | Urlop C: wymagane 0, obsada ≥ 3 | SPEŁNIONY | `repair.test.ts` |
| 6 | Naprawa: dokładnie 1 osoba z pracy zdalnej | SPEŁNIONY | `repair.test.ts` (10 os., obsada 3 + 3) |
| 7 | „Dostępnych 5 osób, potrzeba co najmniej 6” | SPEŁNIONY | `feasibility.test.ts`, `repair.test.ts` |
| 8 | Zamiana dozwolona 4 → 3 | SPEŁNIONY | `swaps.test.ts`, E2E (P6 = TAK) |
| 9 | Zamiana zablokowana z liczbami | SPEŁNIONY | `swaps.test.ts`, E2E |
| 10 | Y nieobecny lub w biurze: niedozwolone z powodem | SPEŁNIONY | `swaps.test.ts`, zrzut `10b-zamiana-zablokowana.png` |
| 11 | Nieobecność anuluje oczekującą zamianę | SPEŁNIONY | `swaps.test.ts` |
| 12 | Determinizm i inny wariant | SPEŁNIONY | `generator.test.ts` |
| 13 | Przypięta komórka | SPEŁNIONY | `generator.test.ts`, E2E |
| 14 | xlsx i JSON | CZĘŚCIOWO | JSON round-trip: SPEŁNIONY (Vitest + E2E). xlsx: plik pobiera się, SheetJS odczytuje siatkę i sumy. **Nie otwierano ręcznie w programie Excel.** |
| 15 | Działa po dwukliku bez internetu | SPEŁNIONY | E2E `file://` offline (Edge, Chrome) |
| – | Test właściwości: 200 losowych zestawów | SPEŁNIONY | `generator.test.ts` (fast-check, ziarno stałe) |

### Wymagania (moduły)

| Moduł | Status | Dowód / uwagi |
|---|---|---|
| A. Dane podstawowe | SPEŁNIONY | zakładka „Pracownicy i kalendarz”: dodaj / dezaktywuj / zmień oznaczenie, wybór miesiąca, kalendarz ze świętami |
| B. Parametry P1–P7 | SPEŁNIONY | „Ustawienia reguł”, tabela D → wymagane, komunikat „nie spełnia nowych reguł w N miejscach” + „Przelicz grafik” |
| C. Generator | SPEŁNIONY | dokładny solver przepływowy zamiast ILP (DECYZJE D-02), H1–H3, S1–S5, determinizm, warianty, przypięcia |
| D. Walidator i wykonalność | SPEŁNIONY | niezależny walidator, bilans tygodni i dni, test dokładny, propozycje „Zastosuj i przelicz”, scenariusz „dokładnie 3” z przywracaniem, wskaźniki |
| E. Nieobecności | SPEŁNIONY | formularz, edycja, usuwanie (z opcjonalną naprawą), lista zmian do akceptacji, pomijanie świąt i weekendów, anulowanie zamian |
| F. Zamiany | SPEŁNIONY | podpowiedzi z powodami, walidacja przed wysłaniem i przed akceptacją, P6, P7, wycofanie, wygasanie, historia |
| G. Widoki | SPEŁNIONY | siatka z sumami i ⚠, widok pracownika (też na telefonie: zrzut `11-pracownik-telefon.png`), widok dnia, xlsx, druk A4 poziomo, JSON; axe: 0 naruszeń WCAG 2.1 A/AA |
| H. Dane demo | SPEŁNIONY | „Wczytaj dane demo”, „Wyczyść wszystko” z potwierdzeniem |
| Teksty w jednym pliku | SPEŁNIONY | `src/texts/pl.ts` (komunikaty logiki i interfejsu) |
| Warstwa danych za interfejsem | SPEŁNIONY | `StateRepository` (ARCHITEKTURA.md) |

### Największe ryzyko przy pokazaniu prototypu kierownictwu

**Wynik „wykonalny” opiera się na ustawieniu „pojemność biura bez limitu”.** Jeśli w biurze jest fizycznie
mniej stanowisk, kierownictwo może wyciągnąć zbyt optymistyczny wniosek. Przy 4 stanowiskach grafik jest
niewykonalny, a przy 5 ma minimalny zapas.
**Jak to ograniczyć:** przed spotkaniem wpisać w „Ustawienia reguł” (P2) **rzeczywistą liczbę stanowisk** w każdym
biurze i pokazać tabelę z RAPORT_DECYZYJNY.md (pojemność 3 / 4 / 5 / 6). Na spotkaniu warto też kliknąć
„Scenariusz: dokładnie 3 osoby”, żeby niedobór był widoczny na żywo.

Drugie ryzyko, techniczne: dane są tylko w jednej przeglądarce na jednym komputerze. Przed prezentacją na innym
komputerze trzeba przenieść kopię JSON albo wczytać dane demo.

## 6. Decyzje do podjęcia przez kierownictwo

1. **Pojemność biur (P2):** ile osób realnie mieści każde biuro. Minimum dla reguły „3 dni w tygodniu” to 5,
   bezpieczniej 6 lub więcej.
2. **Reguła tygodni niepełnych (P4):** proporcjonalna (obecna; 4 dni robocze dają 2 dni w biurze), „w dół”
   (łagodniejsza dla krótkich tygodni) czy sztywna (zawsze 3; w styczniu +15 dni w biurze, wymaga pojemności ≥ 6).
3. **Zasady zamian:** czy wolno oddać dzień poniżej minimum (P6; obecnie nie) i czy zamiana wymaga zgody
   administratora (P7; obecnie nie).

Szczegóły i tabela porównawcza: [RAPORT_DECYZYJNY.md](RAPORT_DECYZYJNY.md).
