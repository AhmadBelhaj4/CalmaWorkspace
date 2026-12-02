# Mutation Sanity Check

Executed on a temporary copy of `src/domain/rules.ts` against `tests/unit/oracle-rules.test.ts` (2026-12-01).

| Mutant | Mutation Applied | Expected Catch | Result |
| :--- | :--- | :--- | :--- |
| M1 | `hasOverlap`: `<` changed to `<=` | B1 | **KILLED** |
| M2 | `checkBufferOnRoom`: `<` changed to `<=` (rejects exact 30 min gap) | B2, B3 | **KILLED** |
| M3 | `checkCapacity`: `>` changed to `>=` (`<=` changed to `<`) | B5 | **KILLED** |
| M4 | `checkMaxDuration`: max duration check disabled | B6 | **KILLED** |
| M5 | `calculateReservationPrice`: `Math.min(hourlySubtotal, dailyRate)` replaced by `hourlySubtotal` | B9 | **KILLED** |
| M6 | `isRoomTypeAllowedForNature`: always returns `true` | B8 | **KILLED** |
| M7 | `calculateOccupancy`: denominator `dailyWindow` altered (`+ 60`) | B12 | **KILLED** |

**Summary:** 7 / 7 mutants killed, 0 surviving mutants.
