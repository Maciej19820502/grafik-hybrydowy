# Dziennik postępu

## Etap 0: pytania, święta, bilans (10.12.2026)

- **Zrobione:** odpowiedzi na 3 pytania (DECYZJE D-01), SWIETA.md (lista ze źródłem, Dz.U. 2025 poz. 296),
  BILANS_STYCZEN_2027.md, PLAN.md, git, package.json z zależnościami.
- **Działa:** n/d (dokumenty).
- **Znane problemy:** brak.
- **Następny krok:** Etap 1, logika domenowa.

## Etap 1: logika domenowa (10.12.2026)

- **Zrobione:** `src/domain`: dates, holidays (Wielkanoc i święta ruchome, Wigilia od 2025), calendar (tygodnie
  pon–nd, pominięcie tygodni bez dni roboczych), rules (P4 w 3 wariantach, arytmetyka całkowitoliczbowa),
  context, solver przepływowy (mcf, weekModel), walidator H1–H3, analiza wykonalności (tabela sum + test dokładny)
  i propozycje naprawy sprawdzane silnikiem. Teksty w `src/texts/pl.ts`.
- **Działa:** 40 testów (przypadki 1, 3, 4, 7, P4 dla D = 0..5 we wszystkich wariantach, bilans zgodny
  z BILANS_STYCZEN_2027.md).
- **Znane problemy:** brak.
- **Następny krok:** Etap 2, testy generatora (determinizm, przypięcia, fast-check).

## Etap 2: generator (10.12.2026)

- **Zrobione:** generator miesięczny tydzień po tygodniu (`generator.ts`), ziarno wariantu, przypięcia,
  tryb „najlepszy możliwy” (gdy niewykonalne). Do modelu dodano węzeł dnia z wypukłym kosztem, żeby obsada
  rozkładała się równo na dni (9 osób dziennie w pełnym tygodniu).
- **Działa:** 50 testów: przypadki 2, 12, 13, kryteria S2–S5, test właściwości fast-check na 200 losowych
  zestawach nieobecności, P2 i P4 (wykonalny ⇒ 0 naruszeń; niewykonalny ⇒ niedobór wykazany).
- **Znane problemy:** brak.
- **Następny krok:** Etap 3, nieobecności i naprawa minimalna.

## Etap 3: nieobecności i naprawa minimalna (10.12.2026)

- **Zrobione:** `absences.ts` (walidacja: zły zakres, poza miesiącem, nakładanie się; weekendy i święta pomijane
  bez błędu), `repair.ts` (tygodnie dotknięte zmianą, przeliczenie z karą za zmianę, lista zmian
  NIEOBECNOSC / POWROT / NAPRAWA), `schedule.ts` (status komórki).
- **Działa:** 56 testów: przypadki 5 i 6, ryzyko (3) (≤ 3 zmiany, tylko w tym samym tygodniu), usunięcie
  nieobecności, naprawa niemożliwa z raportem.
- **Znane problemy:** anulowanie zamian przy nowej nieobecności realizuje etap 4.
- **Następny krok:** Etap 4, zamiany.

## Etap 4: zamiany trybu pracy (10.12.2026)

- **Zrobione:** `swaps.ts`: kandydaci z powodami odmowy, walidacja przed wysłaniem i przed akceptacją
  (P6, przypięcia, nieobecność, „już w biurze”, duplikaty, dni minione), przepływ
  OCZEKUJE → (CZEKA_NA_ADMINA) → ZREALIZOWANA / ODRZUCONA / WYCOFANA / KONFLIKT / WYGASLA / ANULOWANA,
  historia zdarzeń, powiadomienia dla stron.
- **Działa:** 63 testy: przypadki 8–11, P6 = TAK, P7 = TAK, konflikt przy zmianie grafiku.
- **Znane problemy:** brak.
- **Następny krok:** Etap 5, interfejs.

## Etap 5: interfejs (10.12.2026)

- **Zrobione:** `src/ui`: przełącznik ról, siatka miesiąca (sumy, kolumny tygodni, ⚠ przy naruszeniach, edycja
  i przypinanie komórek), wskaźniki, raport wykonalności z propozycjami („Zastosuj i przelicz”),
  scenariusz „dokładnie 3” i przywracanie, ustawienia P1–P7 z tabelą D → wymagane, nieobecności z oknem
  naprawy, historia zamian i zatwierdzanie (P7), kalendarz pracownika, skrzynka propozycji, widok dnia,
  pracownicy i kalendarz, dane i eksport. Zrzuty ekranu w `docs/zrzuty`, poprawki po przeglądzie.
- **Działa:** typecheck czysty, build do jednego pliku.
- **Znane problemy:** brak.
- **Następny krok:** Etap 6, eksporty i build.

## Etap 6: eksporty, dane demo, build (10.12.2026)

- **Zrobione:** eksport xlsx (arkusze Grafik, Podsumowanie, Parametry, Naruszenia), druk (CSS, A4 poziomo),
  eksport i import JSON z walidacją, dane demo, „Wyczyść wszystko” z potwierdzeniem, `netlify.toml`.
  Build: `dist/grafik-hybrydowy.html` (ok. 650 KB, wszystko w środku, bez CDN).
- **Działa:** 66 testów jednostkowych (w tym odczyt wygenerowanego pliku .xlsx i round-trip JSON).
- **Znane problemy:** brak.
- **Następny krok:** Etap 7, E2E i dokumentacja.

## Etap 7: E2E, przegląd wizualny, dokumentacja (10.12.2026)

- **Zrobione:** 13 testów E2E (Playwright) uruchamianych w Edge **i** Chrome na `file://` w trybie offline
  (przypadki 3, 8, 9, 13, 14, 15, nieobecność z naprawą, błędne daty, uszkodzony JSON, druk do PDF),
  audyt dostępności axe (0 naruszeń WCAG 2.1 A/AA), zrzuty ekranu wszystkich widoków (`docs/zrzuty`)
  i poprawki po ich obejrzeniu. Dokumentacja: START_TUTAJ.md, REGULY.md, RAPORT_DECYZYJNY.md
  (+ TABELA_WARIANTOW.md z silnika), ARCHITEKTURA.md, RAPORT_KONCOWY.md.
- **Działa:** 66 testów jednostkowych, 25 testów E2E (13 w Edge, 12 w Chrome), typecheck, build.
- **Znane problemy:** nie sprawdzono ręcznie otwarcia pliku .xlsx w samym programie Excel (plik jest odczytywany
  biblioteką SheetJS w testach). Tygodnie na przełomie miesięcy liczone uproszczenie (D-03).
- **Następny krok:** decyzje kierownictwa (RAPORT_DECYZYJNY.md, punkt 5), potem roadmapa (backend, logowanie).
