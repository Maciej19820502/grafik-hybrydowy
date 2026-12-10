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
