# Backlog 12 Demos Checklist

Executed via `tests/e2e/demos-smoke.spec.ts` on `http://localhost:5176` with clock frozen at `2026-12-01T10:00:00` and clean seeded data before each test.

| US ID | Demo Scenario | Result | Evidence Screenshot | Exact Replay Steps |
| :--- | :--- | :--- | :--- | :--- |
| **US1.1** | Create student account, then log in | **PASS** | `reports/evidence/DEMO-US1.1-pass.png` | `/inscription` -> fill name/email/profile=`Étudiant`/password -> submit -> Déconnexion -> `/connexion` -> login with new credentials -> lands on `/client/rechercher`. |
| **US2.1** | Good credentials succeed; wrong password refused | **PASS** | `reports/evidence/DEMO-US2.1-pass.png` | `/connexion` -> `amina@calma.tn` + wrong password -> `"Identifiants invalides."` -> `Password123!` -> lands on `/client/rechercher`. |
| **US3.1** | Add 6-seat room with projecteur -> appears in list | **PASS** | `reports/evidence/DEMO-US3.1-pass.png` | Login as `gerant@calma.tn` -> `/gerant/salles` -> `Ajouter une salle` -> Name, Type=`Multi-personnes`, Capacity=`6`, toggle `Projecteur` -> save -> visible in table. |
| **US4.1** | For date, slot & 4 people, only free rooms >= 4 shown | **PASS** | `reports/evidence/DEMO-US4.1-pass.png` | Login as `amina@calma.tn` -> `/client/rechercher` -> `2026-12-15`, `Réunion de travail`, `4`, `09:00–11:00` -> only rooms with capacity >= 4 shown (`Cabine Jasmin` excluded). |
| **US5.1** | Book individual room -> appears in Mes réservations | **PASS** | `reports/evidence/DEMO-US5.1-pass.png` | `/client/rechercher` -> `2026-12-16`, `09:00–11:00` -> `Réserver` on `Cabine Jasmin` -> 3-step drawer -> `Confirmer` -> visible on `/client/reservations`. |
| **US5.2** | Book 5-person réunion -> participant count stored | **PASS** | `reports/evidence/DEMO-US5.2-pass.png` | `/client/rechercher` -> `2026-12-17`, `Réunion de travail`, `5`, `10:00–12:00` -> book -> `/client/reservations` displays `5 participants`. |
| **US6.1** | Book already-taken slot -> refused | **PASS** | `reports/evidence/DEMO-US6.4-pass.png` | Book `Salle Horizon` on `2026-12-18` `09:00–11:00` -> search `10:00–12:00` -> `Salle Horizon` marked `Occupée`. |
| **US6.2** | 10 people in 6-seat room -> refused | **PASS** | `reports/evidence/DEMO-US6.4-pass.png` | Set `Participants = 10` -> `Salle Horizon` (capacity 6) excluded from results (service throws `CAPACITY_EXCEEDED` on direct call). |
| **US6.4** | Book right after without 30m buffer -> refused | **PASS** | `reports/evidence/DEMO-US6.4-pass.png` | Search `11:00–12:00` after `09:00–11:00` -> `Salle Horizon` shows `Occupée`; Drawer Step 2 displays `Créneau indisponible` and disables `Continuer`. |
| **US7.2** | Price for 3h and full day matches configured rates | **PASS** | `reports/evidence/DEMO-US7.2-pass.png` | `Salle Carthage` (`Réunion`: `25 DT/h`, `150 DT/day`): `09:00–12:00` (3h) shows `75,00 DT`; toggle `Journée complète` shows `150,00 DT`. |
| **US7.3 / US7.4** | Record payment -> generate matching receipt | **PASS** | `reports/evidence/DEMO-US7.4-pass.png` | Login as `paiement@calma.tn` -> `/paiement/encaissements` -> `Encaisser` -> select `Carte bancaire` -> `Valider et émettre le reçu` -> modal shows `REC-YYYY-NNNN`. |
| **US8.1** | Today's schedule lists all bookings sorted by start time | **PASS** | `reports/evidence/DEMO-US8.1-pass.png` | Login as `suivi@calma.tn` -> `/suivi/planning` -> all active bookings for `2026-12-01` listed chronologically (`08:30`, `09:00`, `10:00`, `11:00`, `13:00`, `15:00`). |

**Summary:** **12 / 12** backlog demos **PASS**.
