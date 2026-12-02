# Configuration Under Test

Discovered from `src/api/seed.ts` (`DEFAULT_SETTINGS`, `rooms`, `DEMO_ACCOUNTS`).

## 1. Rules & Time Grid
- **Opening hours:** `08:00` (`480` min) to `20:00` (`1200` min)
- **Slot granularity:** `30` minutes
- **Buffer (`temps de battement`):** `30` minutes
- **Max hourly duration:** `240` minutes (`4 h`)
- **Full-day option (`Journée complète`):** `08:00–20:00`, exempt from `maxDurationMinutes`

## 2. Rates per Room Type (DT)
| Room Type | Hourly Rate | Daily Rate (`Journée complète` / cap) |
| :--- | :--- | :--- |
| `individuelle` | `8 DT / h` | `50 DT` |
| `multi-personnes` | `18 DT / h` | `110 DT` |
| `reunion` | `25 DT / h` | `150 DT` |
| `formation` | `40 DT / h` | `240 DT` |

## 3. Seeded Rooms (8)
| ID | Name | Type | Capacity | Equipment |
| :--- | :--- | :--- | :--- | :--- |
| `room-1` | Cabine Jasmin | `individuelle` | 1 | `prise`, `ecran` |
| `room-2` | Cabine Olivier | `individuelle` | 1 | `prise` |
| `room-3` | Salle Médina | `multi-personnes` | 4 | `tableau_blanc`, `prise`, `ecran` |
| `room-4` | Salle Horizon | `multi-personnes` | 6 | `projecteur`, `tableau_blanc`, `prise` |
| `room-5` | Salle Carthage | `reunion` | 8 | `ecran`, `visioconference`, `tableau_blanc`, `prise` |
| `room-6` | Salle Sidi Bou | `reunion` | 12 | `projecteur`, `visioconference`, `tableau_blanc`, `prise` |
| `room-7` | Atelier Bizerte | `formation` | 16 | `projecteur`, `tableau_blanc`, `prise` |
| `room-8` | Amphithéâtre Calma | `formation` | 20 | `projecteur`, `ecran`, `visioconference`, `tableau_blanc`, `prise` |

## 4. Demo Accounts (Passwords omitted per security rule)
| Role | Email | Profile |
| :--- | :--- | :--- |
| `gerant` | `gerant@calma.tn` | — |
| `agent_suivi` | `suivi@calma.tn` | — |
| `agent_paiement` | `paiement@calma.tn` | — |
| `client` | `amina@calma.tn` | `etudiant` |
| `client` | `youssef@calma.tn` | `eleve_secondaire` |
| `client` (extra seed) | `fedi.dev@calma.tn` | `developpeur` |
| `client` (extra seed) | `salma.startup@calma.tn` | `entrepreneur` |
