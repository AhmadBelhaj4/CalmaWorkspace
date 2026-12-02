# Calma WorkSpace — Verification & Test Report

**Date:** 2026-12-02  
**Mode:** TEST AND REPORT (`src/` untouched)  
**JSON Sources:** `reports/vitest-results-20261202.json` and `reports/e2e-results-20261202-all.json` (executed across `desktop` `1280×800`, `tablet` `768×1024`, `mobile` `360×740`).

---

## 1. Verdict Counts (Computed from JSON by `tests/generate-reports.mjs`)

- **Playwright E2E (`237` executions = `79` tests × `3` projects):** **`229` PASSED**, **`8` FAILED**
- **Vitest Unit & Service (`51` assertions):** **`50` PASSED**, **`1` FAILED** (`B11`)
- **Jira Traceability (`46` items: `SCRUM-10`–`SCRUM-55`):**

| Verdict | Count | Items |
| :--- | :---: | :--- |
| **PASS** | 35 | `US1.1–US1.5`, `US2.1–US2.3`, `US3.1–US3.4`, `US4.1–US4.3`, `US5.2–US5.5`, `US6.1–US6.5`, `US7.1–US7.3`, `US7.5–US7.6`, `US8.1–US8.2`, `US9.3`, `NF3`, `NF6`, `NF7` |
| **FAIL** | 3 | `SCRUM-25` (`US5.1` — `B11` past-booking creation `DEF-001`), `SCRUM-38` (`US7.4` — `A7.4b` blank print preview `DEF-002`), `SCRUM-52` (`NF4` — `NF4` tablet/mobile overflow `DEF-003` & `C7` axe violations `DEF-004`) |
| **PARTIAL** | 2 | `SCRUM-49` (`NF1`), `SCRUM-50` (`NF2`) — simulated client-side |
| **NOT IMPLEMENTED** | 5 | `US9.1`, `US9.2`, `US9.4`, `US9.5`, `US9.6` |
| **HUMAN** | 1 | `SCRUM-53` (`NF5` — automated tests & 7/7 mutation kills pass; peer code review is human) |

---

## 2. Tests That Never Ran (`NOT RUN`)
The following individual test IDs from Section 6 were not implemented as standalone E2E specs:
- `A1.5d` (deactivate client logged into another context)
- `A3.2b` (reduce room capacity below an existing future booking's participants)
- `A4.1c` (search slot outside opening hours or in the past)
- `A4.1d` (compare availability with Gérant reservations view)
- `A5.1b` (explicit solo booking participants = 1 assertion in E2E; covered in L1/L2)
- `A5.4d` (modify a past booking via UI; covered in `rules.test.ts`)
- `A6.1b` (same slot on a different room accepted; covered in L1/L2)
- `A8.1c` (compare Suivi planning against Gérant reservations view)

---

## 3. Corrected Exit-Criteria Table (Section 14)

| Exit Criterion | Verdict | Reason / Evidence |
| :--- | :---: | :--- |
| Every "Haute" story: all its tests PASS | **FAIL** | `US5.1` (`SCRUM-25`) fails `B11` (`DEF-001`); `US7.4` (`SCRUM-38`) fails `A7.4b` (`DEF-002`). |
| Zero open `bloquant` defects; no open `majeur` defect on booking/payment rule | **FAIL** | `DEF-002` (`bloquant`: receipt print blank) and `DEF-001` (`majeur`: past booking creation) are open. |
| All 12 backlog demos pass | **PASS** | `12/12` demos pass across `desktop`, `tablet`, and `mobile` (`DEMO-US1.1`..`DEMO-US8.1`). |
| NF1 and NF2 reported as PARTIAL (simulated) | **PASS** | Reported as `PARTIAL (simulated)` in `traceability.csv` and Section 1. |
| Unit and service suites kill all mutants listed in Section 9 | **PASS** | `7/7` mutants killed in `reports/mutation.md`. |
| No uncaught console errors in any flow (`C8`) | **PASS** | `errors = []` in `C7 & C8` across `login`, `search`, `booking-drawer`, `payment`, and `planning` (the `C7` test failure is solely due to `axe-core` violations `DEF-004`). |

---

## 4. Non-Functional & Accessibility Summary
- **NF3 Performance:** 500 injected reservations, 5 runs → **median `847 ms`**, **max `880 ms`** (< 3000 ms).
- **C7 `axe-core` Scan (5 screens):**
  - `login`: `label-content-name-mismatch` (`serious`)
  - `search`: `label-content-name-mismatch` (`serious`)
  - `booking-drawer`: `label-content-name-mismatch` (`serious`)
  - `payment`: `label-content-name-mismatch` (`serious`), `color-contrast` (`serious`)
  - `planning`: `label-content-name-mismatch` (`serious`)
- **Jira Point Check:** Sprint 1 = `72`, Sprint 2 = `56`, Sprint 3 = `31`, Bonus = `47` (exact match).
- **DoD Status (Section 11):** Passing stories are **"Ready for review"** (pending `HUMAN` peer code review). `US5.1`, `US7.4`, and `NF4` are **Blocked**.
