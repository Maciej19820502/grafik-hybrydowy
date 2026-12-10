# START TUTAJ: Grafik pracy hybrydowej

Instrukcja dla osoby, która **nie jest programistą**. Nie trzeba niczego instalować ani mieć internetu.
Aplikacja to jeden plik, który otwiera się w przeglądarce Chrome albo Edge.

Każdy krok ma dwie podpowiedzi: **„Jeśli się udało, zobaczysz…”** oraz **„Jeśli widzisz coś innego…”**.

---

## Krok 1. Otwórz aplikację

1. Otwórz Eksplorator plików (ikona żółtego folderu na pasku zadań).
2. Przejdź do folderu `C:\test1012\dist`.
3. Kliknij dwukrotnie plik **`grafik-hybrydowy.html`**.

**Jeśli się udało, zobaczysz:** okno przeglądarki z ciemnym paskiem u góry i napisem
„Grafik pracy hybrydowej” oraz żółtą etykietą „TRYB DEMONSTRACYJNY”.

**Jeśli widzisz coś innego:**
- Plik otworzył się w Notatniku albo innym programie: kliknij plik **prawym** przyciskiem myszy,
  wybierz „Otwórz za pomocą”, a potem „Microsoft Edge” albo „Google Chrome”.
- Biała strona bez treści: naciśnij klawisz F5 (odśwież). Jeśli nadal jest biało, użyj przeglądarki Edge
  albo Chrome (nie Internet Explorer).

> Ważne: dane zapisują się **w tej przeglądarce na tym komputerze**. Jeśli otworzysz plik w innej
> przeglądarce, zobaczysz pustą aplikację. Do przenoszenia danych służy kopia JSON (krok 8).

---

## Krok 2. Wczytaj dane demonstracyjne

1. Kliknij zakładkę **„Dane i eksport”** (u góry, ostatnia po prawej).
2. Kliknij niebieski przycisk **„Wczytaj dane demo”**.
3. W okienku kliknij **„Tak, wczytaj dane demo”**.

**Jeśli się udało, zobaczysz:** zielony pasek „Wczytano dane demo: 15 pracowników A–O i 4 nieobecności…”.

**Jeśli widzisz coś innego:** jeśli okienko się nie pojawiło, kliknij przycisk jeszcze raz. Jeśli pojawił się
żółty pasek „Problem z zapisem danych”, aplikacja działa, ale nie zapamięta danych po zamknięciu.
Zrób wtedy kopię JSON (krok 8) przed zamknięciem karty.

---

## Krok 3. Wygeneruj grafik na styczeń 2027

1. Kliknij zakładkę **„Grafik miesiąca”** (pierwsza z lewej).
2. Kliknij niebieski przycisk **„Wygeneruj grafik”**.

**Jeśli się udało, zobaczysz:**
- zielony pasek „Grafik spełnia wszystkie reguły (0 naruszeń)”,
- tabelę: wiersze to pracownicy A–O, kolumny to dni stycznia. W komórkach są litery **A** (biuro A),
  **B** (biuro B), **Z** (zdalnie), **U/N** (nieobecność). Weekendy są szare, święta (1.01 i 6.01) różowe.
- kolumny **T1–T4** z liczbą „dni w biurze / wymagane” dla każdej osoby,
- pod tabelą wiersze „Biuro A”, „Biuro B”, „Zdalnie”, „Nieobecni” z liczbą osób w każdym dniu,
- na dole „Wskaźniki”: 19 dni roboczych, 157 wymaganych i 157 przydzielonych dni w biurze, 0 naruszeń.

**Jeśli widzisz coś innego:**
- Czerwony pasek „Przy obecnych regułach grafiku nie da się ułożyć”: ktoś zmienił parametry. Przejdź do
  „Ustawienia reguł”, kliknij „Przywróć wartości domyślne”, potem „Zapisz” i wróć do kroku 3.
- Chcesz inny układ przy tych samych regułach? Kliknij „Wygeneruj inny wariant”.

---

## Krok 4. Sprawdź, dlaczego „dokładnie 3 osoby w biurze” nie działa

1. Kliknij zakładkę **„Wykonalność”**.
2. Kliknij **„Scenariusz: dokładnie 3 osoby w biurze”**.

**Jeśli się udało, zobaczysz:** czerwoną ramkę „NIEWYKONALNY” z listą tygodni (np. „potrzeba 42 dni w biurze,
a dostępnych jest tylko 30 miejsc”), propozycje zmian z przyciskami „Zastosuj i przelicz” oraz tabelę
„Bilans tygodni”.

3. Kliknij **„Przywróć poprzednie parametry”**.

**Jeśli się udało, zobaczysz:** zieloną ramkę „WYKONALNY”.

**Jeśli widzisz coś innego:** jeśli przycisk „Przywróć poprzednie parametry” jest szary, parametry są już
przywrócone. Wystarczy przejść dalej.

---

## Krok 5. Dodaj urlop

1. Kliknij zakładkę **„Nieobecności”**.
2. W polu „Pracownik” wybierz **B**.
3. W polu „Od” wpisz lub wybierz **19.01.2027**, w polu „Do” też **19.01.2027**.
4. Rodzaj zostaw: „Urlop wypoczynkowy”. Kliknij **„Dodaj nieobecność”**.

**Jeśli się udało, zobaczysz:** okienko „Proponowane zmiany w grafiku” z listą, np. „B: 19.01 Biuro B → Nieobecność”,
oraz zmiany zaproponowane przez aplikację albo informację, że dodatkowe zmiany nie są potrzebne.

5. Kliknij **„Zatwierdź nieobecność i zmiany”**.

**Jeśli się udało, zobaczysz:** zielony pasek „Zapisano nieobecność.” i nowy wiersz na liście nieobecności.
W „Grafik miesiąca” w wierszu B, w kolumnie 19, pojawi się „U/N”.

**Jeśli widzisz coś innego:** czerwony komunikat pod formularzem mówi, co poprawić (np. „Data »do« jest
wcześniejsza niż data »od«”). Popraw daty i kliknij „Dodaj nieobecność” jeszcze raz.

---

## Krok 6. Przetestuj zamianę dnia między pracownikami

Prototyp nie ma logowania. Zamiast tego przełączasz się między rolami w polu **„Działam jako”** (prawy górny róg).

1. W polu „Działam jako” wybierz **„Pracownik A”**.

**Jeśli się udało, zobaczysz:** „Mój grafik: pracownik A”, tygodnie z dniami i licznikiem
„W biurze: 3 / wymagane 3”.

2. Przy dowolnym dniu w biurze (np. „Biuro A”) kliknij **„Zaproponuj zamianę”**.

**Jeśli się udało, zobaczysz:** okienko z czerwonym komunikatem, np. „Po zamianie miałbyś 2 dni w biurze
w tygodniu 11.01–15.01, a wymagane są 3”. To poprawne zachowanie: reguła P6 nie pozwala zejść poniżej minimum.
Kliknij „Zamknij”.

3. Żeby zobaczyć udaną zamianę: wybierz w „Działam jako” **„Administrator”**, wejdź w „Ustawienia reguł”,
   zaznacz pole **P6** i kliknij „Zapisz”.
4. Wróć do „Pracownik A”, kliknij „Zaproponuj zamianę”, wybierz osobę z listy „Możesz zaproponować”
   i kliknij **„Wyślij propozycję”**.

**Jeśli się udało, zobaczysz:** zielony pasek „Wysłano propozycję…”.

5. W „Działam jako” wybierz osobę, której zaproponowałeś zamianę. Kliknij zakładkę **„Propozycje”**
   (liczba w kółku oznacza nowe sprawy), potem **„Akceptuję”**.

**Jeśli się udało, zobaczysz:** „Zamiana zaakceptowana.” Jako Administrator w zakładce „Zamiany” zobaczysz
historię ze statusem „zrealizowana”.

**Jeśli widzisz coś innego:** jeśli lista „Możesz zaproponować” jest pusta, wybierz inny dzień. Wszyscy
pozostali mogą być już w biurze albo nieobecni (powody są na liście „Niedostępni”).
Na koniec przywróć P6 (odznacz i „Zapisz”), jeśli chcesz wrócić do zasad domyślnych.

---

## Krok 7. Wyeksportuj grafik do Excela

1. Jako **Administrator** kliknij zakładkę „Grafik miesiąca”.
2. Kliknij **„Eksport do Excela”**.

**Jeśli się udało, zobaczysz:** u góry przeglądarki informację o pobranym pliku `grafik-2027-01.xlsx`.
Po otwarciu w Excelu są cztery arkusze: Grafik, Podsumowanie, Parametry, Naruszenia.

**Jeśli widzisz coś innego:** jeśli przeglądarka pyta, czy zachować plik, wybierz „Zachowaj”. Plik jest
w folderze „Pobrane”.

Wydruk: przycisk **„Drukuj”** obok. Grafik drukuje się poziomo na kartce A4.

---

## Krok 8. Zrób kopię zapasową (JSON)

1. Kliknij zakładkę **„Dane i eksport”**.
2. Kliknij **„Pobierz kopię zapasową (JSON)”**.

**Jeśli się udało, zobaczysz:** pobrany plik `grafik-kopia-RRRR-MM-DD.json` w folderze „Pobrane”.

Odtworzenie danych (np. na innym komputerze): ta sama zakładka, przycisk **„Wczytaj kopię zapasową (JSON)”**,
wybierz plik.

**Jeśli się udało, zobaczysz:** zielony pasek „Wczytano kopię zapasową…”.

**Jeśli widzisz coś innego:** komunikat „Plik nie jest poprawnym plikiem JSON…” oznacza zły albo uszkodzony plik.
Wybierz inny plik kopii.

---

## Co dalej

- Reguły prostym językiem: [docs/REGULY.md](docs/REGULY.md)
- Materiał dla kierownictwa: [docs/RAPORT_DECYZYJNY.md](docs/RAPORT_DECYZYJNY.md)
- Raport końcowy z samooceną: [docs/RAPORT_KONCOWY.md](docs/RAPORT_KONCOWY.md)
