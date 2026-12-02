# Defects Found

Severity scale:
- `bloquant`: a core flow or a booking/payment rule is broken.
- `majeur`: feature partially wrong or an important message missing.
- `mineur`: cosmetic or wording.

All defects are `OPEN` (no `src/` files modified during verification).

---

### DEF-002 — Receipt print preview (`A7.4b`) renders blank page
- **Severity:** `bloquant` *(Core `US7.4` payment receipt printing flow is broken—outputs an empty page.)*
- **Test ID:** `A7.4b` (`desktop`, `tablet`, `mobile`)
- **Rule / Story:** US7.4 (`SCRUM-38`), US7.6 (`SCRUM-40`)
- **Steps to reproduce:**
  1. Log in as `agent_paiement` and open `/paiement/historique`.
  2. Click `Imprimer` on any receipt and open Print Preview (`media: 'print'`).
- **Expected:** Clean single-page A5 receipt visible (`.print-only-container`).
- **Actual:** `.print-only-container` is `hidden` under `media: 'print'` (see `reports/evidence/A7.4b-print.png`).
- **Suspected cause:** `src/components/common/Modal.tsx` places `no-print` on the outer `.backdrop` element, which hides `ReceiptPrintable` inside it.
- **Status:** `OPEN`

---

### DEF-001 — Past bookings accepted by service layer (`B11`, `DEC-06`)
- **Severity:** `majeur` *(Booking rule gap: past dates are rejected on modify/cancel but not on creation.)*
- **Test ID:** `B11` (`tests/service/services-l2.test.ts`)
- **Rule / Story:** `DEC-06`, US5.1 (`SCRUM-25`)
- **Steps to reproduce:**
  1. Call `reservationsService.createReservation` with a date 2 days in the past (`2026-11-29`).
- **Expected:** Rejected with `ApiError` (`VALIDATION_ERROR`).
- **Actual:** Resolved and persisted an active reservation on `2026-11-29`.
- **Suspected cause:** `validateReservation` (`src/domain/rules.ts`) and `createReservation` (`src/api/reservationsService.ts`) omit `isReservationInFuture(...)`.
- **Status:** `OPEN`

---

### DEF-003 — Horizontal overflow on Gérant Occupancy at `768px` and `360px` (`NF4`, `C10`)
- **Severity:** `majeur` *(Layout partially broken on tablet/mobile—page scrolls horizontally, though occupancy data and bars remain readable.)*
- **Test ID:** `NF4 & C10` (`tablet`, `mobile`)
- **Rule / Story:** NF4 (`SCRUM-52`), US8.2 (`SCRUM-42`)
- **Steps to reproduce:**
  1. Log in as `gerant` at `768×1024` or `360×740` and open `/gerant/occupation`.
- **Expected:** `scrollWidth <= clientWidth` (no horizontal page overflow).
- **Actual:** `scrollWidth` exceeds `clientWidth` (`468 > 360` on mobile).
- **Suspected cause:** SVG charts in `src/pages/gerant/GerantOccupancyPage.tsx` (`minWidth: 420` / `480`) inside grid cards lack `min-width: 0` on `.chartsRow > *` and `.card`.
- **Status:** `OPEN`

---

### DEF-004 — `axe-core` serious accessibility violations across all 5 scanned screens (`C7`)
- **Severity:** `majeur` *(WCAG 2.1 Level A / AA violations detected across login, search, booking drawer, payment, and planning.)*
- **Test ID:** `C7` (`desktop`, `tablet`, `mobile`)
- **Rule / Story:** NF4 (`SCRUM-52`)
- **Axe Rules Triggered (`impact: serious`):**
  - `label-content-name-mismatch` (`wcag21a` / `wcag253`): triggered on `login` (`a[aria-label="Retour à l'accueil"]`), `search`, `booking-drawer`, `payment`, and `planning` (`NavLink[aria-label="Accueil Calma"]` wrapping visible `"calma"` text).
  - `color-contrast` (`wcag2aa`): triggered on `payment` (`/paiement/encaissements`).
- **Status:** `OPEN`

---

### DEF-005 — Native HTML5 validation tooltips are not in French (`A1.2b`, `A7.1b`)
- **Severity:** `mineur` *(Invalid email / negative rate are correctly blocked from saving, so US1.2 and US7.1 pass, but browser-locale native tooltips appear instead of French inline `role="alert"` messages.)*
- **Test ID:** `A1.2b`, `A7.1b`
- **Rule / Story:** US1.2 (`SCRUM-12`), US7.1 (`SCRUM-35`)
- **Suspected cause:** `<form>` elements in `src/pages/client/ClientProfilePage.tsx` and `src/pages/gerant/GerantRulesRatesPage.tsx` lack `noValidate`.
- **Status:** `OPEN`
