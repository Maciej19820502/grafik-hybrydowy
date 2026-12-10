# Raport decyzyjny: zasady pracy hybrydowej (styczeń 2027)

Materiał dla kierownictwa. Liczby policzył silnik aplikacji (skrypt `npm run decision-report`,
tabela źródłowa w [TABELA_WARIANTOW.md](TABELA_WARIANTOW.md)). Ręczny bilans, zgodny z wynikami: [BILANS_STYCZEN_2027.md](BILANS_STYCZEN_2027.md).

## 1. Najważniejsze w trzech zdaniach

1. Zasada „**dokładnie 3 osoby w każdym biurze**” jest **sprzeczna** z zasadą „każdy 3 dni w biurze”.
   W pełnym tygodniu daje 30 miejsc na 45 potrzebnych dni, więc brakuje 15 (w całym styczniu 51).
2. Obie zasady da się pogodzić, gdy biuro mieści **co najmniej 5 osób** dziennie (przy 6 lub bez limitu jest zapas).
   W biurach jest wtedy średnio ok. **9 osób dziennie** (po 4–5 w każdym biurze).
3. Do decyzji zostają: pojemność biur, sposób liczenia tygodni ze świętem lub urlopem oraz zasady zamian
   (punkt 5). Aplikacja pozwala sprawdzić każdy wariant przed decyzją.

## 2. Dlaczego „dokładnie 3” nie działa

| | Pełny tydzień (5 dni) | Tydzień 4–8.01 (4 dni, święto 6.01) |
|---|---|---|
| Potrzebne dni w biurze | 15 osób × 3 = **45** | 15 × 2 = **30** (wariant proporcjonalny) |
| Miejsca przy 3 + 3 osobach dziennie | 2 × 3 × 5 = **30** | 2 × 3 × 4 = **24** |
| Brakuje | **15** | **6** |

Żeby wszyscy mieli 3 dni w biurze, potrzeba średnio 45 / 5 = **9 osób w biurach dziennie**.
„3 osoby” może więc być tylko **minimalną** obsadą, a nie liczbą docelową.

Co zrobić, jeśli powierzchnia naprawdę mieści tylko 3 osoby? Trzeba zmniejszyć wymaganie dni w biurze.
Silnik sprawdził, że przy pojemności 3 grafik da się ułożyć dopiero przy minimum **1 dnia w biurze w tygodniu**.
Przy 2 dniach brakuje miejsc w tygodniu ze świętem.

## 3. Porównanie wariantów: styczeń 2027, 15 osób, bez nieobecności

Minimalna obsada (P1) = 3 osoby w każdym biurze. Minimum w pełnym tygodniu (P3) = 3 dni.

| Pojemność biura (P2) | Tydzień niepełny (P4) | Wykonalny? | Brakuje dni w biurze | Dni w biurze łącznie | Średnio w biurach dziennie | Średnie obłożenie biura |
|---|---|---|---|---|---|---|
| 3 | proporcjonalny | NIE | 51 | 114 z 165 | 6,0 | 3,0 |
| 3 | w dół | NIE | 51 | 114 z 165 | 6,0 | 3,0 |
| 3 | sztywny | NIE | 66 | 114 z 180 | 6,0 | 3,0 |
| 4 | proporcjonalny | NIE | 15 | 150 z 165 | 7,9 | 3,9 |
| 4 | w dół | NIE | 15 | 150 z 165 | 7,9 | 3,9 |
| 4 | sztywny | NIE | 28 | 152 z 180 | 8,0 | 4,0 |
| 5 | proporcjonalny | **TAK** | 0 | 165 | 8,7 | 4,3 |
| 5 | w dół | **TAK** | 0 | 165 | 8,7 | 4,3 |
| 5 | sztywny | NIE | 5 | 175 z 180 | 9,2 | 4,6 |
| 6 | proporcjonalny | **TAK** | 0 | 165 | 8,7 | 4,3 |
| 6 | w dół | **TAK** | 0 | 165 | 8,7 | 4,3 |
| 6 | sztywny | **TAK** | 0 | 180 | 9,5 | 4,7 |
| bez limitu | proporcjonalny | **TAK** | 0 | 165 | 8,7 | 4,3 |
| bez limitu | w dół | **TAK** | 0 | 165 | 8,7 | 4,3 |
| bez limitu | sztywny | **TAK** | 0 | 180 | 9,5 | 4,7 |

Jak czytać tabelę:
- **„Dni w biurze łącznie”** przy wariantach niewykonalnych to „ile się zmieści z ilu wymaganych” (grafik roboczy).
- **Proporcjonalny i „w dół” dają w styczniu to samo.** Różnią się dopiero przy tygodniach 3-dniowych i 1-dniowych
  (np. urlop 2 dni w tygodniu): proporcjonalny wymaga wtedy 2 dni w biurze, „w dół” 1 dzień.
- **Sztywny** wymaga 3 dni także w tygodniu ze świętem. W styczniu to 15 dni w biurze więcej (180 zamiast 165)
  i potrzebna pojemność co najmniej 6.
- Przy pojemności 5 lub większej i regule proporcjonalnej każdy ma w styczniu **11 dni w biurze na 19 roboczych**
  (58%).

Ten sam rachunek z przykładowymi urlopami (C, H, M, K) jest w [TABELA_WARIANTOW.md](TABELA_WARIANTOW.md).
Wnioski się nie zmieniają: pojemność 4 jest za mała, 5 wystarcza przy regule proporcjonalnej.

## 4. Na co zwrócić uwagę

- **Pojemność 5 to minimum bez zapasu przy regule sztywnej** (brakuje 5 dni). Przy regule proporcjonalnej
  zapas w pełnym tygodniu wynosi 5 miejsc (50 na 45), czyli mało na nieprzewidziane zdarzenia.
- **Nieobecności zmniejszają potrzeby** (urlopowicz w danym tygodniu ma mniejsze minimum), ale mogą zagrozić
  **minimalnej obsadzie** w konkretnym dniu. Ryzyko pojawia się, gdy tego samego dnia nieobecnych jest
  10 z 15 osób (zostaje 5, a potrzeba 6). Aplikacja zgłasza to przed ułożeniem grafiku.
- **Tygodnie na przełomie miesięcy** są w prototypie liczone uproszczenie (tylko dni z planowanego miesiąca).
  Do wdrożenia na stałe trzeba to dopracować.

## 5. Decyzje do podjęcia przez kierownictwo

Aplikacja nie przesądza o wyborze. Poniżej opcje i ich skutki.

| Decyzja | Opcje | Skutek |
|---|---|---|
| **Pojemność biur (P2)** | 4 / 5 / 6 / bez limitu | Przy 4 grafik jest niewykonalny. Przy 5 wykonalny, z małym zapasem. Przy 6 lub bez limitu jest zapas na urlopy i zamiany. Obecne ustawienie (decyzja właściciela): **bez limitu, minimum 3 osoby w biurze**. |
| **Tydzień ze świętem lub urlopem (P4)** | proporcjonalny / w dół / sztywny | Proporcjonalny (obecny) jest najbardziej intuicyjny: 4 dni robocze dają 2 dni w biurze. „W dół” łagodniejszy dla krótkich tygodni. Sztywny zwiększa obecność w biurze o ok. 9% w styczniu, ale wymaga pojemności ≥ 6. |
| **Zamiany poniżej minimum (P6)** | NIE / TAK | NIE (obecne): reguła 3 dni jest zawsze spełniona, ale zamiana jest możliwa tylko dla osób z nadwyżką dni. TAK: więcej elastyczności kosztem łamania minimum (widoczne w raporcie naruszeń). |
| **Zatwierdzanie zamian (P7)** | NIE / TAK | NIE (obecne): wystarczy zgoda obu pracowników. TAK: administrator ma kontrolę, ale dochodzi mu praca. |
| **Minimalna obsada (P1)** | 3 lub inna | 3 osoby w każdym biurze jest spełnione przy każdym wykonalnym wariancie z tabeli. Podniesienie do 4 i 4 wymaga 8 osób dziennie, co przy 9 osobach średnio nadal działa. |

**Propozycja kolejności rozmów:** (1) czy biuro fizycznie mieści 5–6 osób, (2) który wariant P4 jest
akceptowalny dla zespołu, (3) czy dopuszczamy zamiany poniżej minimum.
