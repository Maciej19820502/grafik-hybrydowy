# Rejestr decyzji

Format: kontekst, decyzja, alternatywy, konsekwencje.

## D-01. Odpowiedzi właściciela na 3 pytania startowe (10.12.2026)

- **Kontekst:** Prompt wymagał trzech pytań na start.
- **Decyzja:**
  - a) Pojemność biura: **„nie ma ograniczeń, ma być nie mniej niż 3 w jednym biurze”**. Przyjęto P1 = 3 (A i B),
    **P2 = bez limitu** (w praktyce ogranicza ją tylko liczba dostępnych pracowników). Pole P2 zostaje w ustawieniach:
    można wpisać liczbę (np. 6) albo zostawić pole puste („bez limitu”).
  - b) Tydzień niepełny: **proporcjonalnie** (wariant 1, domyślny).
  - c) Zamiana poniżej minimum: **nie** (P6 = NIE, domyślne).
- **Alternatywy:** P2 = 6 z promptu.
- **Konsekwencje:** Przypadki testowe z promptu, które zakładają P2 = 6 lub 5 (np. przypadek 4), ustawiają P2 jawnie
  w teście. Bilans w BILANS_STYCZEN_2027.md podaje wyniki i dla „bez limitu”, i dla 3, 4, 5, 6.

## D-02. Silnik: dokładny algorytm przepływu o minimalnym koszcie zamiast ILP w WASM

- **Kontekst:** Prompt rekomenduje ILP (highs-js / glpk.js w WASM) i ostrzega przed ryzykiem działania WASM
  w pliku otwieranym z dysku (file://).
- **Decyzja:** Problem ma strukturę sieci przepływowej i to zostało wykorzystane. Grafik dzieli się na tygodnie.
  W każdym tygodniu jest graf: źródło, pracownicy, dni, ujście. Krawędź pracownik→dzień istnieje, gdy pracownik
  jest dostępny. Pojemności to: wymagane minimum i maksimum na pracownika, oraz obsada dzienna od P1_A + P1_B
  do P2_A + P2_B. Rozwiązuje to przepływ o minimalnym koszcie (successive shortest paths z Bellmanem-Fordem),
  napisany w czystym TypeScripcie. Podział osób z danego dnia na biura A i B jest osobnym, prostym krokiem.
  Przy symetrycznych biurach każdy podział liczby n na [P1_A..P2_A] i [P1_B..P2_B] jest wykonalny.
  - Ograniczenia twarde (H1, H2) to krawędzie z kosztem -10⁹ za jednostkę („obowiązkowe”).
  - S1 (nadwyżka): koszt 10⁵ za każdy dzień ponad minimum.
  - S3 (sprawiedliwość): koszt nadwyżki rośnie z liczbą nadwyżek pracownika w miesiącu.
  - Równe rozłożenie osób na dni: wypukły koszt za kolejne osoby w danym dniu.
  - S5 (rotacja): małe koszty losowe z ziarna, inne w każdym tygodniu.
  - S2 i S4 (równowaga A/B, stałe biuro): w kroku podziału na biura, według „biura macierzystego” pracownika.
- **Dlaczego to dobre:** Algorytm jest **dokładny** dla twardych ograniczeń. Jeśli grafik istnieje, zostanie
  znaleziony. Jeśli nie, liczba niezaspokojonych jednostek to dokładny niedobór (twierdzenie o maksymalnym
  przepływie i minimalnym przekroju). Nie ma WASM, nie ma ryzyka z file://, plik jest mały, a wynik jest
  deterministyczny. Dla 15 × 5 krawędzi w tygodniu liczy się w milisekundach.
- **Alternatywy:** highs-js (ok. 2,5 MB WASM w base64, ryzyko z file:// i trudniejsze debugowanie), heurystyka
  zachłanna (nie daje pewności „niewykonalne”).
- **Konsekwencje:** Kryteria miękkie są realizowane leksykograficznie przez skalę kosztów, nie przez osobne
  przebiegi solvera. Sprawiedliwość miesięczna (S3) liczona jest tydzień po tygodniu, zachłannie między tygodniami.
  Przy jednakowej dostępności różnica max–min wynosi i tak 0, bo bez nadwyżek każdy ma dokładnie swoje minimum.

## D-03. Uproszczenie: tygodnie na przełomie miesięcy

- **Kontekst:** Założenie 3 z promptu.
- **Decyzja:** Do tygodniowego minimum liczą się tylko dni robocze tygodnia należące do planowanego miesiąca.
  Tydzień 28.12–3.01 ma 0 dni roboczych w styczniu 2027 i nie jest planowany.
- **Konsekwencje:** Tydzień przełomu (np. 29.03–2.04) dostaje wymaganie proporcjonalne do dni w danym miesiącu.
  W docelowej wersji należy łączyć grafiki dwóch miesięcy (roadmapa).

## D-04. Warstwa danych: repozytorium nad localStorage

- **Decyzja:** Interfejs `StateRepository` (`load`, `save`, `clear`) z implementacją `LocalStorageRepository`.
  Cały stan to jeden obiekt `AppState` (JSON, z polem `schemaVersion`). Logika domenowa (`src/domain`) nie zna
  React ani localStorage.
- **Alternatywy:** IndexedDB (zbędna przy kilkudziesięciu kilobajtach).
- **Konsekwencje:** Backend (np. Supabase) to nowa implementacja `StateRepository` i, docelowo, rozbicie na tabele
  według modelu z ARCHITEKTURA.md.

## D-05. Nadwyżka (P5) a minimalna obsada

- **Decyzja:** P5 = TAK pozwala przydzielić pracownikowi więcej dni niż minimum, ale z wysokim kosztem, więc tylko
  gdy bez tego nie da się zapewnić P1. P5 = NIE ustawia sztywny limit: każdy dokładnie swoje minimum.

## D-06. Naprawa minimalna = ten sam solver z karą za zmianę

- **Decyzja:** Naprawa przelicza tylko tygodnie, których dotyczy zmiana. Koszt zachowania obecnego dnia w biurze
  jest ujemny, a każda nowa komórka w biurze kosztuje „karę za zmianę” plus 100 × (dni w biurze danej osoby w tym
  tygodniu). Kara za zmianę jest większa niż koszt nadwyżki, więc solver woli zostawić nadwyżkę niż przestawiać
  ludzi. Wynik porównuje się ze starym grafikiem i pokazuje jako listę zmian do akceptacji.
- **Konsekwencje:** Zmienia się najmniej komórek, jak to możliwe (test: jednodniowa nieobecność zmienia 1 komórkę).

## D-07. Święto w sobotę i dodatkowe dni wolne

- **Decyzja:** W ustawieniach kalendarza jest pole `extraDaysOff: string[]` (daty ISO). Takie dni traktuje się jak
  święto „Dzień wolny (za święto w sobotę / decyzja firmy)”. Aplikacja nie liczy automatycznie, który dzień
  pracodawca wyznaczy, bo to jego decyzja.

## D-08. Walidator niezależny od silnika

- **Decyzja:** `validateSchedule()` liczy wszystko od nowa z samych komórek grafiku, kalendarza i nieobecności.
  Nie korzysta z żadnej struktury silnika. Każdy test generatora przepuszcza wynik przez walidator.

## D-09. Analiza wykonalności: tabela z promptu + dokładny test przepływu

- **Kontekst:** Prosta tabela sum (Σ minimów vs miejsca) jest warunkiem koniecznym, ale nie zawsze wystarczającym.
  Przykład: dużo nieobecności skupionych w jednym dniu, a wymagania „wiszą” na konkretnych osobach.
- **Decyzja:** Raport pokazuje tabelę sum dokładnie jak w prompcie. Dodatkowo silnik przepływowy rozstrzyga
  wykonalność dokładnie. Gdy sumy się zgadzają, a przepływ nie, raport mówi o „niedoborze strukturalnym” i wskazuje
  tydzień i osoby albo dni, których nie da się obsadzić.

## D-10. Biblioteki

- React 19 + Vite 8 + vite-plugin-singlefile 2 + TypeScript 6. Wersje sprawdzone w rejestrze npm 10.12.2026.
- SheetJS (xlsx) 0.20.3 z oficjalnego źródła cdn.sheetjs.com. Pobierany przy instalacji, nie w czasie działania.
  Pakiet `xlsx` w rejestrze npm (0.18.5) jest porzucony i ma znane podatności.
- Vitest 5, fast-check 4, Playwright 1.x z przeglądarką **Microsoft Edge zainstalowaną w systemie**
  (`channel: 'msedge'`), bez pobierania osobnego Chromium.

## D-11. Równomierne rozłożenie osób na dni: węzeł dnia w sieci

- **Kontekst:** Pierwsza wersja modelu miała koszt wypukły tylko per biuro. Silnik dawał dni z 10 i 8 osobami
  zamiast 9 i 9 (wykrył to test przypadku 2).
- **Decyzja:** Dodano węzeł „dzień” z kosztem wypukłym za kolejne osoby w biurach danego dnia.
- **Konsekwencje:** W pełnym tygodniu jest dokładnie 9 osób dziennie (test). Biura A i B różnią się najwyżej o 1 osobę.

## D-12. „Dziś” a zamiany

- **Decyzja:** Zamiany dotyczą dni ≥ dzisiejszej daty komputera. Propozycje na dni minione dostają status
  „wygasła” przy otwarciu aplikacji. Planowany styczeń 2027 jest w całości w przyszłości, więc wszystkie dni
  można zamieniać.

## D-13. Zapis nieobecności „bez naprawy”

- **Decyzja:** Administrator może zapisać nieobecność bez zmian w grafiku. Aplikacja usuwa wtedy przydział
  z dnia nieobecności (nieobecność ma pierwszeństwo, H3 nie może być naruszone). Ewentualne braki obsady
  pokazuje jako naruszenia H1 z przyciskiem „Przelicz grafik”.

## D-14. Potwierdzenia bez okien przeglądarki

- **Decyzja:** Potwierdzenia („Wyczyść wszystko”, „Wczytaj dane demo”) to okna w aplikacji, a nie `window.confirm`.
  Są dostępne z klawiatury (Esc zamyka, Tab nie wychodzi poza okno) i testowalne automatycznie.

## D-15. Plik wynikowy w repozytorium

- **Decyzja:** Katalog `dist/` jest w repozytorium, żeby właściciel mógł otworzyć `dist/grafik-hybrydowy.html`
  bez budowania. `dist/index.html` to ta sama treść, do publikacji na Netlify.

## D-16. Testy E2E w Edge i Chrome zainstalowanych w systemie

- **Decyzja:** Playwright korzysta z przeglądarek zainstalowanych w Windows (`channel: msedge` i `chrome`),
  w trybie offline, na pliku `file://`. To odpowiada scenariuszowi „dwuklik bez internetu”. Dodatkowo
  automatyczny audyt dostępności axe-core (WCAG 2.1 A/AA).
