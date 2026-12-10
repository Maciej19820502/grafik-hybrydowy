# Reguły grafiku prostym językiem

Wszystkie parametry zmienia się w aplikacji, w zakładce **„Ustawienia reguł”**, bez programisty.

## Parametry (P1–P7)

| | Co oznacza | Wartość obecna | Przykład |
|---|---|---|---|
| **P1** | Najmniej osób w każdym biurze w każdym dniu roboczym (osobno A i B) | 3 i 3 | W środę w biurze A musi być co najmniej 3 osoby. |
| **P2** | Najwięcej osób, które mieści biuro jednego dnia (osobno A i B). Puste pole = bez limitu | bez limitu (decyzja właściciela) | Przy P2 = 5 szósta osoba nie dostanie biura A tego dnia. |
| **P3** | Ile dni w tygodniu każdy pracuje w biurze, gdy tydzień ma pełne 5 dni roboczych | 3 | Tydzień 11–15.01: każdy 3 dni w biurze. |
| **P4** | Jak liczyć minimum, gdy tydzień jest krótszy (święto, urlop) | proporcjonalnie | Patrz tabela niżej. |
| **P5** | Czy wolno dać komuś więcej dni w biurze niż minimum. Tylko wtedy, gdy inaczej biuro nie miałoby 3 osób | TAK | 10 osób, każda 1 dzień = 10 osobodni, a do obsady potrzeba 30. Ktoś musi przyjść częściej. |
| **P6** | Czy przy zamianie wolno oddać dzień w biurze, jeśli spadnie się przez to poniżej swojego minimum | NIE | A ma 3 dni (minimum 3), więc nie może oddać dnia. Gdyby miał 4, może. |
| **P7** | Czy zamiana wymaga zgody administratora | NIE (wystarczy zgoda obu osób) | Przy TAK: X proponuje, Y akceptuje, administrator zatwierdza. |

### P4: tydzień niepełny

**D** to liczba dni roboczych pracownika w danym tygodniu (bez weekendu, świąt i jego nieobecności).

| D (dni robocze) | 5 | 4 | 3 | 2 | 1 | 0 |
|---|---|---|---|---|---|---|
| Wariant 1 – **proporcjonalny** (obecny): 3 × D / 5 zaokrąglone „po szkolnemu” | 3 | 2 | 2 | 1 | 1 | 0 |
| Wariant 2 – proporcjonalny w dół: 3 × D / 5 zaokrąglone w dół | 3 | 2 | 1 | 1 | 0 | 0 |
| Wariant 3 – sztywny: 3, chyba że pracownik ma mniej dni | 3 | 3 | 3 | 2 | 1 | 0 |

Przykład: tydzień 4–8.01.2027 ma święto 6.01, więc D = 4. W wariancie proporcjonalnym każdy musi być w biurze
2 dni, w sztywnym 3 dni.

## Reguły twarde (H1–H3): muszą być spełnione zawsze

- **H1. Obsada biur:** w każdym biurze w każdym dniu roboczym jest co najmniej P1 osób i najwyżej P2.
- **H2. Minimum tygodniowe:** każdy pracownik ma w tygodniu co najmniej tyle dni w biurze, ile wynika z P3 i P4.
- **H3. Dni wolne:** nikt nie jest przydzielony do biura w weekend, w święto ani w dniu swojej nieobecności.

Jeśli przy danych parametrach nie da się spełnić H1–H3, aplikacja **nie układa grafiku po cichu**.
Pokazuje raport: który tydzień albo dzień, ilu miejsc brakuje i co można zmienić. Grafik roboczy z naruszeniami
powstaje tylko na wyraźne polecenie („Ułóż najlepszy możliwy”). Naruszenia są wtedy oznaczone ⚠.

## Kryteria miękkie (S1–S5): spełniane „w miarę możliwości”, w tej kolejności

1. **S1. Bez nadmiaru:** nikt nie ma więcej dni w biurze niż minimum, chyba że to konieczne dla obsady.
2. **S2. Równe biura:** w danym dniu w biurach A i B jest podobna liczba osób (różnica najwyżej 1).
   Aplikacja dodatkowo rozkłada osoby równo na dni tygodnia (np. 9 osób każdego dnia).
3. **S3. Sprawiedliwość:** w miesiącu każdy ma podobną liczbę dni w biurze. Przy jednakowej dostępności
   wychodzi dokładnie tyle samo (w styczniu 2027: po 11 dni).
4. **S4. Stałe biuro:** każdy ma „swoje” biuro (na przemian A, B według kolejności liter) i zwykle w nim pracuje.
5. **S5. Rotacja:** dni w biurze zmieniają się między tygodniami, żeby nie spotykały się ciągle te same osoby.

## Obliczenie kluczowe: dlaczego „dokładnie 3 osoby” nie wystarcza

- W pełnym tygodniu 15 osób × 3 dni = **45 dni w biurze** potrzebnych.
- Przy dokładnie 3 osobach w każdym z 2 biur: 3 × 2 × 5 dni = **30 miejsc**.
- Brakuje **15 miejsc** w każdym pełnym tygodniu. Średnio potrzeba 45 / 5 = **9 osób w biurach dziennie**
  (np. 5 w jednym i 4 w drugim).

## Zamiany

Pracownik X, który ma dany dzień w biurze, proponuje zamianę pracownikowi Y, który tego dnia pracuje zdalnie.
Po akceptacji Y idzie do biura X, a X pracuje zdalnie. Obsada biura się nie zmienia. Aplikacja:
- pokazuje, z kim zamiana jest możliwa, a z kim nie (z powodem: „jest nieobecny”, „ma tego dnia już biuro”);
- blokuje zamianę, jeśli X spadłby poniżej minimum (P6 = NIE), z liczbami w komunikacie;
- sprawdza wszystko ponownie przy akceptacji. Jeśli grafik się w międzyczasie zmienił, zamiana jest „nieaktualna”;
- anuluje propozycję, gdy któraś ze stron dostanie nieobecność w tym dniu, i informuje obie strony;
- propozycje dotyczące dni minionych wygasają.

## Nieobecności i naprawa grafiku

Nieobecność wyłącza pracownika z całego dnia (ani biuro, ani zdalnie). Weekendy i święta w zakresie są pomijane.
Gdy grafik już istnieje, aplikacja przelicza **tylko tydzień, którego dotyczy zmiana**, i zmienia jak najmniej
komórek. Przy brakach wybiera najpierw osoby z najmniejszą liczbą dni w biurze w tym tygodniu. Przed zapisem
pokazuje listę zmian do akceptacji, np. „C: 12.01 Zdalnie → Biuro A”.
