# Dni ustawowo wolne od pracy w Polsce

**Źródło (sprawdzone 10.12.2026):** Obwieszczenie Marszałka Sejmu RP z dnia 6 marca 2025 r. w sprawie ogłoszenia
jednolitego tekstu ustawy z dnia 18 stycznia 1951 r. o dniach wolnych od pracy, **Dz.U. 2025 poz. 296**
(https://api.sejm.gov.pl/eli/acts/DU/2025/296/text.pdf). Wigilię dodała ustawa z 6 grudnia 2024 r.
(Dz.U. 2024 poz. 1965, https://eli.gov.pl/api/acts/DU/2024/1965/text.html), obowiązująca od **1 lutego 2025 r.**

## Art. 1 pkt 1 (brzmienie z tekstu jednolitego)

| Lit. | Dzień | Rodzaj | Jak liczony w aplikacji |
|---|---|---|---|
| a | 1 stycznia – Nowy Rok | stały | 01-01 |
| b | 6 stycznia – Święto Trzech Króli | stały | 01-06 |
| c | pierwszy dzień Wielkiej Nocy | ruchomy | Wielkanoc (algorytm Meeusa/Jonesa/Butchera) |
| d | drugi dzień Wielkiej Nocy | ruchomy | Wielkanoc + 1 dzień |
| e | 1 maja – Święto Państwowe | stały | 05-01 |
| f | 3 maja – Święto Narodowe Trzeciego Maja | stały | 05-03 |
| g | pierwszy dzień Zielonych Świątek | ruchomy | Wielkanoc + 49 dni (zawsze niedziela) |
| h | dzień Bożego Ciała | ruchomy | Wielkanoc + 60 dni (czwartek) |
| i | 15 sierpnia – Wniebowzięcie NMP | stały | 08-15 |
| j | 1 listopada – Wszystkich Świętych | stały | 11-01 |
| k | 11 listopada – Narodowe Święto Niepodległości | stały | 11-11 |
| ka | 24 grudnia – Wigilia Bożego Narodzenia | stały, **od 2025 r.** | 12-24 dla roku ≥ 2025 |
| l | 25 grudnia – pierwszy dzień Bożego Narodzenia | stały | 12-25 |
| m | 26 grudnia – drugi dzień Bożego Narodzenia | stały | 12-26 |

Pkt 2: niedziele (w aplikacji weekend sobota–niedziela jest i tak dniem nieroboczym w systemie pon–pt).

Art. 1a (dzień wolny ustanowiony rozporządzeniem w stanie epidemii) jest poza zakresem: nie da się go przewidzieć.

## Wyniki funkcji `polishHolidays(rok)` (sprawdzane testami)

| Święto | 2026 | 2027 | 2028 |
|---|---|---|---|
| Wielkanoc | 5.04 (nd) | 28.03 (nd) | 16.04 (nd) |
| Poniedziałek Wielkanocny | 6.04 | 29.03 | 17.04 |
| Zielone Świątki | 24.05 | 16.05 | 4.06 |
| Boże Ciało | 4.06 | 27.05 | 15.06 |

**Styczeń 2027:** 1.01 (piątek, Nowy Rok), 6.01 (środa, Trzech Króli). 19 dni roboczych.

## Święto w sobotę

Pracodawca musi wtedy oddać pracownikowi inny dzień wolny (art. 130 § 2 Kodeksu pracy). W styczniu 2027 r. żadne
święto nie wypada w sobotę. W kodzie jest na to miejsce: lista `extraDaysOff` (dodatkowe dni wolne firmy)
w ustawieniach kalendarza, opisana w DECYZJE.md (D-07).
