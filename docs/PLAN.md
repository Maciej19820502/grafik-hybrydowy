# Plan realizacji

| Etap | Zakres | Kryterium zakończenia |
|---|---|---|
| 0 | Pytania startowe, SWIETA.md, BILANS_STYCZEN_2027.md, DECYZJE.md, PLAN.md, repozytorium git | dokumenty w repo, commit |
| 1 | `src/domain`: kalendarz i święta, reguły P1–P7 (P4 we wszystkich wariantach), analiza wykonalności, walidator | testy: przypadki 1, 3, 4, 7 + tabela P4 dla D = 0..5 |
| 2 | Silnik przepływowy, generator, determinizm, ziarno wariantu, blokady ręczne, „najlepszy możliwy” | przypadki 2, 12, 13 + walidator na każdym wyniku + fast-check (200 zestawów) |
| 3 | Nieobecności (zakresy, pomijanie świąt i weekendów), naprawa minimalna z listą zmian | przypadki 5, 6 + test „zmienia się mało komórek” |
| 4 | Zamiany: kandydaci z powodami, walidacja P6, przepływ P7, wygasanie, anulowanie przy nieobecności, historia | przypadki 8–11 |
| 5 | Interfejs: siatka, widok pracownika, widok dnia, ustawienia, raport wykonalności, scenariusz „dokładnie 3”, role | typecheck + ręczny przegląd |
| 6 | Eksport xlsx / druk / JSON, dane demo, build do jednego HTML | plik `dist/grafik-hybrydowy.html` |
| 7 | E2E Playwright (Edge), zrzuty ekranu i poprawki, dokumentacja, raport końcowy | przypadki 14, 15, RAPORT_KONCOWY.md |

Struktura katalogów: patrz ARCHITEKTURA.md (powstaje w etapie 7, szkic poniżej).

```
src/domain/   czyste funkcje (bez React): calendar, holidays, rules, solver, generator, validator,
              feasibility, absences, repair, swaps, types, rng
src/data/     repozytorium stanu (localStorage), dane demo, import/eksport JSON
src/ui/       komponenty React, teksty (texts.ts), eksport xlsx
tests/unit    Vitest
tests/e2e     Playwright
```
