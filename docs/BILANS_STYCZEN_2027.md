# Ręczny bilans miejsc i potrzeb – styczeń 2027

Wzorzec dla testów automatycznych (`tests/unit/bilans.test.ts`).

## Kalendarz

| Tydzień (pon–nd) | Dni robocze w styczniu | Uwagi |
|---|---|---|
| T0: 28.12.2026–3.01.2027 | 0 | 1.01 (pt) Nowy Rok; 28–31.12 to grudzień, więc tydzień nie wchodzi do planu |
| T1: 4–10.01 | 4 (4, 5, 7, 8) | 6.01 (śr) Trzech Króli |
| T2: 11–17.01 | 5 | |
| T3: 18–24.01 | 5 | |
| T4: 25–31.01 | 5 | |
| **Razem** | **19** | |

## Parametry przyjęte na starcie

P1 = 3 osoby w każdym biurze, P2 = bez limitu (odpowiedź właściciela), P3 = 3, P4 = proporcjonalny,
P5 = tak (nadwyżka tylko, gdy to konieczne), P6 = nie, P7 = nie.

Wymagane dni w biurze według P4, wariant proporcjonalny: min(3, round(3·D/5)).
D = 5 daje 3, D = 4 daje 2 (2,4 zaokrąglone), D = 3 daje 2 (1,8), D = 2 daje 1 (1,2), D = 1 daje 1 (0,6), D = 0 daje 0.

## Bilans bez nieobecności, 15 osób

„Miejsca” to suma po dniach min(P2_A + P2_B, liczba dostępnych osób). Przy P2 bez limitu to po prostu liczba
dostępnych osób, czyli 15. „Minimalna obsada” to P1_A + P1_B = 6 osób dziennie.

| Tydzień | Dni | Wymagane na osobę | Σ wymaganych | Miejsca | Minimalna obsada w tygodniu | Wynik |
|---|---|---|---|---|---|---|
| T1 | 4 | 2 | 30 | 4 × 15 = 60 | 4 × 6 = 24 | wykonalny; 30 ≥ 24, więc bez nadwyżki |
| T2 | 5 | 3 | 45 | 75 | 30 | wykonalny |
| T3 | 5 | 3 | 45 | 75 | 30 | wykonalny |
| T4 | 5 | 3 | 45 | 75 | 30 | wykonalny |
| **Miesiąc** | **19** | **11** | **165** | | | |

- Średnio w biurach: T1 30 / 4 = 7,5 osoby dziennie (w praktyce 8, 8, 7, 7); T2–T4 45 / 5 = **9 osób dziennie**
  (np. 5 + 4 albo 4 + 5).
- Każdy pracownik: 2 + 3 + 3 + 3 = **11 dni w biurze w styczniu** na 19 dni roboczych.
- Średnie obłożenie biura: 165 / (19 × 2) ≈ 4,34 osoby na biuro dziennie.

## Scenariusz „dokładnie 3 osoby” (P1 = P2 = 3)

Miejsca = min(3 + 3, 15) = 6 dziennie.

| Tydzień | Σ wymaganych | Miejsca | Niedobór |
|---|---|---|---|
| T1 | 30 | 4 × 6 = 24 | **6** |
| T2 | 45 | 5 × 6 = 30 | **15** |
| T3 | 45 | 30 | **15** |
| T4 | 45 | 30 | **15** |
| Miesiąc | 165 | 114 | **51** |

## Porównanie pojemności P2 (oba biura jednakowo), P4 proporcjonalny

| P2 | Miejsca T1 | Miejsca T2–T4 | Wykonalny? |
|---|---|---|---|
| 3 | 24 / 30 | 30 / 45 | NIE |
| 4 | 32 / 30 | 40 / 45 | NIE (T2–T4 brakuje 5) |
| 5 | 40 / 30 | 50 / 45 | TAK |
| 6 | 48 / 30 | 60 / 45 | TAK |
| bez limitu | 60 / 30 | 75 / 45 | TAK |

## Wariant sztywny P4 w T1 (przypadek testowy 4)

Wymagane min(3, 4) = 3 na osobę, czyli 45 dni na 4 dni robocze.
P2 = 6: 4 × 12 = 48 ≥ 45, wykonalny. P2 = 5: 4 × 10 = 40 < 45, niewykonalny, niedobór 5.

## Dane demo (nieobecności)

C urlop 11–15.01, H urlop 20–22.01, M delegacja 7.01, K urlop 25–29.01.

| Tydzień | Zmiana | Σ wymaganych | Najmniej dostępnych osób w dniu |
|---|---|---|---|
| T1 | M: D = 3, wymagane round(1,8) = 2 (bez zmiany) | 30 | 14 (7.01) |
| T2 | C: D = 0, wymagane 0 | 42 | 14 |
| T3 | H: D = 2, wymagane round(1,2) = 1 | 43 | 14 (20–22.01) |
| T4 | K: D = 0, wymagane 0 | 42 | 14 |

Wszystkie tygodnie są wykonalne. Miesiąc: 157 wymaganych dni w biurze.
