n# Calma WorkSpace — Implementation Plan

> **Scope:** Complete implementation blueprint for **Calma WorkSpace**, a French-language, frontend-only room-booking prototype built with **React 18 + Vite + TypeScript**, **React Router**, **CSS Modules + CSS Design Tokens**, and **Vitest**, backed by `localStorage` behind an asynchronous service layer with strict domain rule enforcement.

---

## 1. Tech Stack & Project Configuration

| Layer | Choice | Notes |
| :--- | :--- | :--- |
| Framework | React 18 + TypeScript (strict) | `"strict": true`, zero `any` allowed |
| Build Tool | Vite | Starts cleanly with `npm install && npm run dev` |
| Routing | `react-router-dom` (v6+) | Declarative role-guarded routes + `/acces-refuse` |
| Styling | CSS Modules + `src/styles/tokens.css` | No UI-kit lock-in, full `@media print` control for receipts, responsive down to `360px` |
| Testing | Vitest (`vitest`, `jsdom`) | Node/jsdom test runner with Web Crypto polyfill in `vitest.setup.ts` if needed |
| Persistence & Auth | Browser `localStorage` + Web Crypto (`crypto.subtle`) | Salted SHA-256 password hashing, expiring session tokens, `storage` event cross-tab sync |

### Mandatory `package.json` Scripts
```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

### French UI Terminology & Prototype Conventions
- **Mandatory French terms:** `Gérant`, `Agent de suivi`, `Agent de paiement`, `temps de battement`, `révision personnelle`, `tâche personnelle`, `réunion de travail`, `formation de groupe`, `reçu`, `Journée complète`, `boîte mail simulée`, `Compte désactivé`, `Accès refusé`, `Réinitialiser les données de démo`.
- **Currency formatting:** Centralize in `src/domain/formatters.ts` (e.g., `DT` or `€`, configurable in one place; `DT` aligns with ISIMS context or `€` for general French UI—pick one consistent format across rates, live price preview, payment recording, and receipts).
- **Prototype notice (`README.md`):** Explicitly state that security (password hashing, tokens, role checks, simulated mailbox) and multi-tab concurrency (`storage` events + pre-write snapshot re-reads) are client-side simulations; a real backend with server-side auth and database transactions would be required in production.

---

## 2. Target File Tree

```text
calma-workspace/
├── index.html
├── package.json
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
├── vite.config.ts
├── vitest.config.ts
├── README.md
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── styles/
    │   ├── tokens.css              # Calm workspace palette, spacing scale, typography, print rules
    │   └── global.css              # Reset, responsive utilities, accessible focus rings
    ├── types/
    │   └── domain.ts               # All strict TS models, enums/unions, API error types
    ├── domain/
    │   ├── rules.ts                # PURE functions only: validation, pricing, search, occupancy
    │   ├── formatters.ts           # Date, HH:mm, duration, currency, French label maps
    │   └── __tests__/
    │       └── rules.test.ts       # Unit tests for all pure domain rules & edge cases
    ├── api/
    │   ├── storage.ts              # Safe localStorage read/write, simulated 150–400 ms latency, ApiError, storage event subscription
    │   ├── crypto.ts               # Salted SHA-256 hashing & random token generation via Web Crypto
    │   ├── seed.ts                 # Date-anchored seed generator (8 rooms, 5 users, ~25 reservations, ~10 payments)
    │   ├── authService.ts          # Signup (US1.1), login (US2.1), logout (US2.2), session, simulated password reset (US2.3)
    │   ├── usersService.ts         # Profile (US1.2), staff creation (US1.3), client list (US1.4), activate/deactivate (US1.5)
    │   ├── roomsService.ts         # Room CRUD + future-booking delete guard (US3.1–US3.3)
    │   ├── settingsService.ts      # Rules (US3.4), rates (US7.1), demo reset
    │   ├── reservationsService.ts  # Search (US4.1/4.3), book (US5.1/5.2), list (US5.3/5.5), modify (US5.4), cancel (US9.3), day schedule (US8.1)
    │   ├── paymentsService.ts      # Record payment (US7.3), receipt REC-YYYY-NNNN (US7.4), history (US7.5/7.6)
    │   ├── analyticsService.ts     # Room & overall occupancy calculation (US8.2)
    │   └── __tests__/
    │       └── services.test.ts    # Integration tests for all 12 acceptance scenarios + edge guards
    ├── context/
    │   ├── AuthContext.tsx         # Session state, login/logout/signup bindings, cross-tab storage sync
    │   └── ToastContext.tsx        # Accessible French error/success toast notifications
    ├── router/
    │   ├── AppRouter.tsx           # Route table per role + fallback redirects
    │   └── RouteGuards.tsx         # RequireAuth + RequireRole (redirects unauthorized roles to /acces-refuse)
    ├── components/
    │   ├── layout/
    │   │   ├── AppShell.tsx        # Header, responsive nav drawer (360px+), main content, footer w/ demo reset
    │   │   └── AppShell.module.css
    │   ├── common/
    │   │   ├── Button.tsx / .module.css
    │   │   ├── Badge.tsx / .module.css
    │   │   ├── Modal.tsx / .module.css
    │   │   ├── LoadingState.tsx
    │   │   ├── EmptyState.tsx
    │   │   └── FormField.tsx       # Accessible <label htmlFor>, inline error text, aria-invalid
    │   ├── booking/
    │   │   ├── RoomCard.tsx
    │   │   ├── RoomDetailsModal.tsx
    │   │   ├── BookingModal.tsx    # Solo/group form + live PriceBreakdown preview before confirm
    │   │   └── PriceBreakdownCard.tsx
    │   └── payment/
    │       ├── RecordPaymentModal.tsx
    │       └── ReceiptPrintable.tsx # Print-friendly REC-YYYY-NNNN layout + window.print() trigger
    └── pages/
        ├── auth/
        │   ├── LoginPage.tsx           # Real login form + collapsible "Comptes de démonstration"
        │   ├── SignupPage.tsx          # Profile selector (4 client types) + password validation
        │   ├── ForgotPasswordPage.tsx  # Email reset request + "Boîte mail simulée" panel + new password step
        │   └── AccessDeniedPage.tsx    # "Accès refusé" screen with safe return link
        ├── client/
        │   ├── ClientSearchPage.tsx        # US4.1, US4.2, US4.3, US5.1, US5.2, US7.2
        │   ├── ClientReservationsPage.tsx  # US5.3, US5.4, US9.3
        │   ├── ClientPaymentsPage.tsx      # US7.6
        │   └── ClientProfilePage.tsx       # US1.2
        ├── gerant/
        │   ├── GerantRoomsPage.tsx         # US3.1, US3.2, US3.3
        │   ├── GerantRulesRatesPage.tsx    # US3.4, US7.1 + Reset demo data
        │   ├── GerantAccountsPage.tsx      # US1.3, US1.4, US1.5
        │   ├── GerantReservationsPage.tsx  # US5.5
        │   └── GerantOccupancyPage.tsx     # US8.2
        ├── suivi/
        │   └── SuiviPlanningPage.tsx       # US8.1 (today's schedule + date picker)
        └── paiement/
            ├── PaiementQueuePage.tsx       # US7.3, US7.4 (reservations & payment/receipt actions)
            └── PaiementHistoryPage.tsx     # US7.5 (full payment history with filters)
```

---

## 3. Data Model (`src/types/domain.ts`)

Use strict TypeScript interfaces and string literal unions:

- **`UserRole`**: `'client' | 'gerant' | 'agent_suivi' | 'agent_paiement'`
- **`ClientProfile`**: `'etudiant' | 'eleve_secondaire' | 'developpeur' | 'entrepreneur'`
- **`User`**:
  - `id: string`, `email: string`, `fullName: string`, `role: UserRole`, `profile?: ClientProfile`
  - `salt: string`, `passwordHash: string`, `isActive: boolean`, `createdAt: string`, `updatedAt: string`
- **`RoomType`**: `'individuelle' | 'multi-personnes' | 'reunion' | 'formation'`
- **`EquipmentKey`**: `'projecteur' | 'tableau_blanc' | 'prise' | 'ecran' | 'visioconference'` (support display labels + allow arbitrary tag labels if Gérant adds custom ones)
- **`Room`**:
  - `id: string`, `name: string`, `type: RoomType`, `capacity: number`, `equipment: string[]`, `description: string`, `createdAt: string`, `updatedAt: string`
- **`ReservationNature`**: `'revision_personnelle' | 'tache_personnelle' | 'reunion_travail' | 'formation_groupe'`
- **`ReservationStatus`**: `'active' | 'cancelled'`
- **`PriceBreakdown`**:
  - `hours: number`, `hourlyRate: number`, `dailyRate: number`, `hourlySubtotal: number`, `finalPrice: number`, `appliedMode: 'horaire' | 'plafond_journee' | 'journee'`
- **`Reservation`**:
  - `id: string`, `roomId: string`, `roomNameSnapshot: string`, `roomTypeSnapshot: RoomType`, `userId: string`, `userNameSnapshot: string`
  - `date: string` (`YYYY-MM-DD`), `startMinutes: number` (integer minutes from midnight, e.g. `480` = `08:00`), `endMinutes: number`, `isFullDay: boolean`
  - `nature: ReservationNature`, `participants: number`, `computedPrice: number`, `priceBreakdown: PriceBreakdown`, `status: ReservationStatus`, `createdAt: string`, `updatedAt: string`
  - *Note on snapshots:* Storing `roomNameSnapshot` and `userNameSnapshot` ensures historical receipts and schedules remain readable even if a room without future bookings is later deleted (US3.3).
- **`PaymentMethod`**: `'especes' | 'carte' | 'virement'`
- **`Payment`**:
  - `id: string`, `reservationId: string`, `userId: string`, `recordedByAgentId: string`, `amount: number`, `method: PaymentMethod`, `paidAt: string`, `receiptNumber: string` (`REC-YYYY-NNNN`)
- **`Settings`**:
  - `openingStartMinutes: number` (default `480`, `08:00`)
  - `openingEndMinutes: number` (default `1200`, `20:00`)
  - `maxDurationMinutes: number` (default `240`, `4 h`)
  - `bufferMinutes: number` (default `30`, `30 min`)
  - `rates: Record<RoomType, { hourlyRate: number; dailyRate: number }>`
- **`Session`**: `{ token: string; userId: string; expiresAt: number }`
- **`SimulatedEmail`**: `{ id: string; toEmail: string; resetToken: string; createdAt: string; used: boolean }`
- **`ApiError`**: `{ code: ApiErrorCode; message: string }`

---

## 4. Pure Domain Engine (`src/domain/rules.ts`)

All functions are **pure** (no `localStorage`, no `React`, no hidden `new Date()` calls—pass `nowDate` / `nowMinutes` explicitly so every test is deterministic).

### Exact Business Rules & Edge Semantics
1. **Time Model & Grid**:
   - Single date (`YYYY-MM-DD`).
   - `startMinutes` and `endMinutes` must lie on the 30-minute grid (`minutes % 30 === 0`), satisfy `startMinutes < endMinutes`, and fall within `[settings.openingStartMinutes, settings.openingEndMinutes]`.
   - When `isFullDay === true`, slot is forced to `[settings.openingStartMinutes, settings.openingEndMinutes]`.
2. **Overlap Check (US6.1)**:
   - `hasOverlap(aStart, aEnd, bStart, bEnd)` returns `aStart < bEnd && bStart < aEnd`.
   - Only checks reservations with `status === 'active'` on the same `roomId` and `date`, excluding `excludeReservationId` (used during modification US5.4).
   - Touching boundaries (`10:00–11:00` and `11:00–12:00`) return `false` for `hasOverlap` (handled independently by the buffer rule when `bufferMinutes > 0`).
   - Failure message (French): `"Chevauchement détecté : cette salle est déjà réservée sur le créneau HH:MM–HH:MM."`
3. **Capacity Check (US6.2)**:
   - Solo natures (`revision_personnelle`, `tache_personnelle`) enforce `participants === 1`.
   - Group natures (`reunion_travail`, `formation_groupe`) require integer `participants >= 1` (and for groups typically `>= 1`, or UI defaults group to `>= 2` while rule checks `1 <= participants <= room.capacity`).
   - Failure message: `"Capacité insuffisante : cette salle accueille au maximum X place(s) (Y demandée(s))."`
4. **Max Duration Check (US6.3)**:
   - If `isFullDay === true`, exempt from `settings.maxDurationMinutes`.
   - Otherwise `(endMinutes - startMinutes) <= settings.maxDurationMinutes`.
   - Failure message: `"Durée maximale dépassée : la réservation horaire est limitée à X h (utilisez l'option Journée complète)."`
5. **Buffer / Temps de battement Check (US6.4)**:
   - Applied **between two active reservations** on the same `roomId` and `date` (not against opening/closing edges—starting at `08:00` or ending at `20:00` is valid when no neighbor interferes).
   - For every existing active reservation `r` (excluding `excludeReservationId`):
     - If `r.endMinutes <= candidateStart` and `candidateStart < r.endMinutes + settings.bufferMinutes`:
       refuse with message stating earliest allowed start: `"Temps de battement non respecté (X min requis après la réservation précédente se terminant à HH:MM). Heure de début au plus tôt : HH:MM."`
     - If `candidateEnd <= r.startMinutes` and `candidateEnd + settings.bufferMinutes > r.startMinutes`:
       refuse with message stating latest allowed end (`r.startMinutes - bufferMinutes`): `"Temps de battement non respecté (X min requis avant la réservation suivante commençant à HH:MM). Heure de fin au plus tard : HH:MM."`
6. **Room-Type Matching (US6.5)**:
   - Mapping:
     - `revision_personnelle` → `['individuelle']`
     - `tache_personnelle` → `['individuelle']`
     - `reunion_travail` → `['reunion', 'multi-personnes']`
     - `formation_groupe` → `['formation']`
   - Used both to filter search results and to reject invalid direct API writes.
7. **Pricing Calculation (US7.1 / US7.2)**:
   - `hours = (endMinutes - startMinutes) / 60`.
   - `hourlySubtotal = hours * rates[room.type].hourlyRate`.
   - If `isFullDay`: `finalPrice = rates[room.type].dailyRate`.
   - Else: `finalPrice = Math.min(hourlySubtotal, rates[room.type].dailyRate)`.
   - Round to 2 decimals safely (`Math.round(val * 100) / 100`).
8. **Room Deletion Guard (US3.3)**:
   - Cannot delete if any `active` reservation on `roomId` is in the future (`r.date > nowDate || (r.date === nowDate && r.endMinutes > nowMinutes)`).
   - Failure message: `"Suppression impossible : cette salle possède X réservation(s) à venir."`
9. **Modification & Cancellation Guards (US5.4 / US9.3)**:
   - Future check: `r.date > nowDate || (r.date === nowDate && r.startMinutes > nowMinutes)`.
   - Paid check: if a `Payment` record exists for `reservationId`, **both modification and cancellation are refused** with a French message directing the user to the `Agent de paiement`.
   - Modification re-runs `validateReservation(...)` excluding `reservation.id` and recomputes `computedPrice`.
10. **Availability Search (US4.1 / US4.3)**:
    - Returns only rooms matching: allowed type for `nature` + optional `typeFilter` + all `requiredEquipment` + `room.capacity >= participants` + passes overlap & buffer checks for the requested date/slot.
11. **Occupancy Rate (US8.2)**:
    - Daily capacity per room = `settings.openingEndMinutes - settings.openingStartMinutes`.
    - Over `[startDate, endDate]` (`dayCount` days):
      - `roomRate = (bookedActiveMinutes / (dayCount * dailyCapacityMinutes)) * 100`
      - `overallRate = (totalBookedActiveMinutes / (rooms.length * dayCount * dailyCapacityMinutes)) * 100`

---

## 5. Async Service Layer (`src/api/*.ts`)

### Core Behavior & Cross-Tab Integrity
- **Only `src/api/storage.ts` touches `localStorage`** (namespaced keys `calma_ws_v1_*`). UI components interact exclusively through `src/api/*Service.ts` and `AuthContext`.
- **Simulated network latency:** Every public service method awaits `simulateLatency()` (random `150–400 ms` delay) and wraps errors into typed `ApiError` objects (`{ code, message }`) with clear French messages (`VALIDATION_ERROR`, `CONFLICT`, `CAPACITY_EXCEEDED`, `BUFFER_VIOLATION`, `UNAUTHORIZED`, `FORBIDDEN`, `ACCOUNT_DISABLED`, `NOT_FOUND`, `ALREADY_PAID`).
- **Write-time re-validation:** Mutation methods (`createReservation`, `updateReservation`, `cancelReservation`, `recordPayment`, `deleteRoom`, `toggleUserActive`) always read the latest state fresh from `localStorage` immediately before running `rules.ts` validation and persisting, guaranteeing no stale React state can bypass overlap/buffer/payment constraints.
- **Cross-tab synchronization:** `storage.ts` exposes `subscribeStorageChanges(onChange)` wired to `window.addEventListener('storage', ...)`. `AuthContext` and active list/schedule views subscribe so changes in Tab A immediately reflect in Tab B (e.g., booked slots disappear from Tab B availability, deactivated users are locked out).

### Authentication & Seed Data (`crypto.ts`, `authService.ts`, `seed.ts`)
- **Password Security:** Generate 16-byte hex salt per user; compute `SHA-256(salt + ":" + password)` via `crypto.subtle.digest`. Never store plaintext passwords.
- **Sessions:** Stored in `calma_ws_v1_session` as `{ token, userId, expiresAt }` (e.g., 24 h TTL). Checked on app boot and on sensitive calls; if user `isActive === false`, clear session and return `"Compte désactivé"`.
- **Simulated Password Reset (US2.3):** `requestPasswordReset(email)` appends a token entry to `calma_ws_v1_mailbox` (if email exists—or returns generic confirmation while populating the demo mailbox for matching users so the prototype remains testable). `ForgotPasswordPage` renders an inspectable **"Boîte mail simulée"** panel displaying the clickable reset link to set a new salted hash.
- **Date-Anchored Seed Data (`seed.ts`):**
  - Runs automatically on first load (`ensureSeeded()`) and on `"Réinitialiser les données de démo"` (`resetDemoData()`).
  - **5 Demo Accounts** (displayed on `LoginPage` inside a collapsible `"Comptes de démonstration"` `<details>` panel—no one-click role-switcher bypass in the app header/UI):
    - Gérant (`gerant@calma.tn` / `Gerant2026!`)
    - Agent de suivi (`suivi@calma.tn` / `Suivi2026!`)
    - Agent de paiement (`paiement@calma.tn` / `Paiement2026!`)
    - Client 1 — Étudiant (`amina.etudiante@calma.tn` / `Client2026!`)
    - Client 2 — Élève du secondaire (`youssef.lycee@calma.tn` / `Client2026!`)
  - **8 Rooms** across all 4 types (`individuelle` × 2 cap 1, `multi-personnes` × 2 cap 4–6, `reunion` × 2 cap 8–10, `formation` × 2 cap 15–20) with varied equipment (`projecteur`, `tableau_blanc`, `prise`, `ecran`, `visioconference`).
  - **~25 Reservations** anchored to local `today` (`today - 4` days through `today + 6` days, including ~6 reservations on `today` itself), constructed/validated against `rules.ts` so seed data has zero overlaps or buffer violations.
  - **~10 Payments** linked to past and today reservations with sequential receipt numbers `REC-YYYY-0001`..`REC-YYYY-0010` across `especes`, `carte`, and `virement`.

---

## 6. Routing, Role Guards & Screens

### Route Guard Architecture (`RouteGuards.tsx`)
- `RequireAuth`: Checks active session from `AuthContext`; unauthenticated users redirect to `/connexion`.
- `RequireRole({ allowedRoles })`: If `user.role` is not in `allowedRoles`, immediately redirects to `/acces-refuse` (`"Accès refusé"`).
- Root `/` redirects cleanly to the user's home route (`/client/rechercher`, `/gerant/occupation`, `/suivi/planning`, `/paiement/encaissements`) or `/connexion`.

### Actor Screens & Flows
1. **Auth & Public Screens**
   - `/connexion`: Email + password form, inline validation, `"Mot de passe oublié ?"` link, `"Créer un compte"` link, collapsible `"Comptes de démonstration"` reference box.
   - `/inscription` (US1.1): Full name, email, password, profile selector (`étudiant`, `élève du secondaire`, `développeur`, `entrepreneur`), creates account and logs in.
   - `/mot-de-passe-oublie` (US2.3): Email request + live `"Boîte mail simulée"` panel showing generated reset link + reset-password form.
   - `/acces-refuse`: Clear French unauthorized message + link back to user's permitted dashboard.
2. **Client (`/client/*`)**
   - `ClientSearchPage` (US4.1, US4.2, US4.3, US5.1, US5.2, US7.2): Search bar (date, start/end on 30-min grid or `"Journée complète"`, reservation nature, participants—locked to 1 for solo natures), secondary filters (room type, equipment checkboxes), room cards with capacity/equipment badges, detail modal (US4.2), and booking modal showing live `PriceBreakdown` before confirmation.
   - `ClientReservationsPage` (US5.3, US5.4, US9.3): Upcoming vs past reservations, payment status badge, `"Modifier"` modal (pre-filled, live recomputed price, disabled/guarded if paid), `"Annuler"` action with confirmation (refused with Agent de paiement notice if paid).
   - `ClientPaymentsPage` (US7.6): List of own payments + button to open printable `Reçu REC-YYYY-NNNN`.
   - `ClientProfilePage` (US1.2): View and edit name, email, and profile category.
3. **Gérant (`/gerant/*`)**
   - `GerantRoomsPage` (US3.1, US3.2, US3.3): Table/cards of rooms + Add/Edit modal (name, type, capacity, equipment multi-select) + Delete button showing future-reservation block error when applicable.
   - `GerantRulesRatesPage` (US3.4, US7.1): Form for opening start/end hours, `durée maximale`, `temps de battement`, per-type `hourlyRate` & `dailyRate`, plus `"Réinitialiser les données de démo"`.
   - `GerantAccountsPage` (US1.3, US1.4, US1.5): Client accounts list, staff accounts list, `"Créer un agent"` modal (`Agent de suivi` / `Agent de paiement`), activate/deactivate toggle (disabled/refused for Gérant account).
   - `GerantReservationsPage` (US5.5): Full center reservations table with filters (date, room, status, payment status).
   - `GerantOccupancyPage` (US8.2): Date range selector (today / 7 days / custom), overall occupancy KPI card + per-room occupancy bars and booked hours breakdown.
4. **Agent de suivi (`/suivi/*`)**
   - `SuiviPlanningPage` (US8.1): Date selector defaulting to today, sorted chronologically by `startMinutes`, showing time slot, room, client name, participant count, nature, and payment status badge (`Payée` / `En attente`).
5. **Agent de paiement (`/paiement/*`)**
   - `PaiementQueuePage` (US7.3, US7.4): Filterable reservations list (`En attente de paiement` / `Payées`), `"Enregistrer le paiement"` modal (amount = `computedPrice`, method: `espèces` | `carte` | `virement`), `"Émettre / Imprimer le reçu"` opening `ReceiptPrintable` (`REC-YYYY-NNNN`, `window.print()`).
   - `PaiementHistoryPage` (US7.5): Complete chronological payment ledger with filters (payment method, date range, receipt/client query) + view/print receipt.

---

## 7. Phased Execution Plan (Aligned with Scrum Increments)

### Phase 1 — Scaffolding, Design System & Pure Domain Core
1. Initialize Vite + React 18 + TypeScript + React Router + Vitest (`npm install`).
2. Create `src/styles/tokens.css` (calm warm-stone neutrals, muted forest/sage accent, tabular numerals, `360px` mobile rules, `@media print` receipt isolation) and `src/styles/global.css`.
3. Define all domain interfaces in `src/types/domain.ts` and French label maps in `src/domain/formatters.ts`.
4. Implement `src/domain/rules.ts` (all pure validation, pricing, search, occupancy, and guard functions).
5. Write comprehensive unit tests in `src/domain/__tests__/rules.test.ts` and verify green with `npm test`.

### Phase 2 — Persistence, Security, Seed & Async Service Layer
1. Implement `src/api/crypto.ts` (salted SHA-256 + tokens) and `src/api/storage.ts` (`localStorage` wrapper, 150–400 ms latency, `ApiError`, `storage` event pub/sub).
2. Implement `src/api/seed.ts` (date-anchored reservations, rooms, rates, demo users, payments/receipts).
3. Implement `authService.ts`, `usersService.ts`, `roomsService.ts`, `settingsService.ts`, `reservationsService.ts`, `paymentsService.ts`, and `analyticsService.ts` with write-time `rules.ts` re-validation.
4. Write service-level tests in `src/api/__tests__/services.test.ts` covering all 12 acceptance scenarios (US1.1–US8.1), deactivation/deletion/modification/cancellation edge cases, and password reset.

### Phase 3 — Increment 1 UI: Auth, Shell, Route Guards, Rooms & Availability
1. Build `AuthContext`, `ToastContext`, `AppShell` (responsive at `360px`, footer demo reset), and common accessible components (`FormField`, `Modal`, `LoadingState`, `EmptyState`, `Badge`).
2. Implement `RouteGuards.tsx` (`RequireAuth`, `RequireRole`) and `AccessDeniedPage`.
3. Implement `LoginPage` (with collapsible demo credentials), `SignupPage` (US1.1), and `ForgotPasswordPage` (US2.3 + simulated mailbox).
4. Implement Gérant Increment 1 screens: `GerantRoomsPage` (US3.1–3.3), `GerantRulesRatesPage` (US3.4, US7.1), `GerantAccountsPage` (US1.3–1.5).
5. Implement Client Increment 1 screens: `ClientProfilePage` (US1.2) and `ClientSearchPage` search/filter/details (US4.1–4.3).

### Phase 4 — Increment 2 UI: Bookings & Rule Feedback
1. Implement `BookingModal` and `PriceBreakdownCard` inside `ClientSearchPage` for solo (`US5.1`) and group (`US5.2`) bookings with real-time validation & pricing (`US6.1–6.5`, `US7.2`).
2. Implement `ClientReservationsPage` (US5.3 list, US5.4 modify modal excluding self, US9.3 cancel with paid check).
3. Implement `GerantReservationsPage` (US5.5).

### Phase 5 — Increment 3 UI: Payments, Receipts, Daily Schedule & Occupancy
1. Implement `ReceiptPrintable` with crisp `@media print` CSS (`REC-YYYY-NNNN`, client, room, slot, breakdown, method, timestamp).
2. Implement `PaiementQueuePage` (US7.3, US7.4), `PaiementHistoryPage` (US7.5), and `ClientPaymentsPage` (US7.6).
3. Implement `SuiviPlanningPage` (US8.1) and `GerantOccupancyPage` (US8.2).

### Phase 6 — Verification & Delivery Audit
1. Run `npm run build` (zero TypeScript or Vite errors).
2. Run `npm test` (100% pass across `rules.test.ts` and `services.test.ts`).
3. Start `npm run dev` and manually verify in browser (desktop + `360px` mobile width + cross-tab booking conflict + `window.print()` receipt preview) all 12 acceptance scenarios plus US2.3, US5.4, US9.3, US8.2, and `"Réinitialiser les données de démo"`.
4. Write `README.md` with setup instructions, demo credentials, prototype limitation notice, and US-to-file mapping table.

---

## 8. Acceptance & User Story Verification Matrix

| US ID | Feature | Primary Layer / Screen | Automated Test Coverage |
| :--- | :--- | :--- | :--- |
| **US1.1** | Client signup with profile | `authService.signup`, `SignupPage` | `services.test.ts` (student signup + login) |
| **US1.2** | View / edit client profile | `usersService.updateProfile`, `ClientProfilePage` | `services.test.ts` |
| **US1.3** | Create Agent de suivi / paiement | `usersService.createStaffAccount`, `GerantAccountsPage` | `services.test.ts` |
| **US1.4** | List client accounts | `usersService.listClients`, `GerantAccountsPage` | `services.test.ts` |
| **US1.5** | Deactivate account (Gérant protected) | `usersService.toggleUserActive`, `GerantAccountsPage` | `services.test.ts` (blocks login, keeps bookings) |
| **US2.1** | Secure login | `authService.login`, `LoginPage` | `services.test.ts` (valid vs wrong password) |
| **US2.2** | Logout | `authService.logout`, `AppShell` | `services.test.ts` |
| **US2.3** | Simulated password reset | `authService.requestPasswordReset`, `ForgotPasswordPage` | `services.test.ts` |
| **US3.1** | Add room | `roomsService.createRoom`, `GerantRoomsPage` | `services.test.ts` (6 seats + projector) |
| **US3.2** | Edit room | `roomsService.updateRoom`, `GerantRoomsPage` | `services.test.ts` |
| **US3.3** | Delete room (blocked if future bookings) | `roomsService.deleteRoom`, `rooms.ts`, `GerantRoomsPage` | `rules.test.ts` & `services.test.ts` |
| **US3.4** | Configure max duration, buffer, hours | `settingsService.updateRules`, `GerantRulesRatesPage` | `services.test.ts` |
| **US4.1** | Search available rooms by date/slot/people | `rules.searchAvailableRooms`, `ClientSearchPage` | `rules.test.ts` & `services.test.ts` (4 people) |
| **US4.2** | View room details | `RoomDetailsModal`, `ClientSearchPage` | Manual UI check |
| **US4.3** | Filter by type & equipment | `rules.searchAvailableRooms`, `ClientSearchPage` | `rules.test.ts` |
| **US5.1** | Book solo room | `reservationsService.createReservation`, `BookingModal` | `services.test.ts` (appears in My Reservations) |
| **US5.2** | Book group room with participant count | `reservationsService.createReservation`, `BookingModal` | `services.test.ts` (5 people réunion) |
| **US5.3** | View my reservations | `reservationsService.listMyReservations`, `ClientReservationsPage` | `services.test.ts` |
| **US5.4** | Modify future unpaid reservation | `reservationsService.updateReservation`, `ClientReservationsPage` | `services.test.ts` (self-excluded, price recomputed) |
| **US5.5** | View all reservations (Gérant) | `reservationsService.listAllReservations`, `GerantReservationsPage` | `services.test.ts` |
| **US6.1** | No slot overlap | `rules.hasOverlap`, `reservationsService` | `rules.test.ts` & `services.test.ts` |
| **US6.2** | Capacity respected | `rules.checkCapacity`, `reservationsService` | `rules.test.ts` & `services.test.ts` (10 in 6 seats) |
| **US6.3** | Max duration (full-day exempt) | `rules.checkMaxDuration`, `reservationsService` | `rules.test.ts` |
| **US6.4** | Buffer / temps de battement | `rules.checkBuffer`, `reservationsService` | `rules.test.ts` & `services.test.ts` |
| **US6.5** | Nature → room type matching | `rules.isRoomTypeAllowedForNature`, `ClientSearchPage` | `rules.test.ts` |
| **US7.1** | Hourly & daily rates per room type | `settingsService.updateRates`, `GerantRulesRatesPage` | `services.test.ts` |
| **US7.2** | Live price calculation (`min()` & full-day) | `rules.calculateReservationPrice`, `PriceBreakdownCard` | `rules.test.ts` & `services.test.ts` (3h + full day) |
| **US7.3** | Record payment | `paymentsService.recordPayment`, `PaiementQueuePage` | `services.test.ts` |
| **US7.4** | Issue printable receipt `REC-YYYY-NNNN` | `paymentsService`, `ReceiptPrintable` | `services.test.ts` |
| **US7.5** | Full payment history + filters | `paymentsService.listAllPayments`, `PaiementHistoryPage` | `services.test.ts` |
| **US7.6** | Client payments & receipts | `paymentsService.listMyPayments`, `ClientPaymentsPage` | `services.test.ts` |
| **US8.1** | Agent de suivi daily sorted schedule | `reservationsService.listDaySchedule`, `SuiviPlanningPage` | `services.test.ts` |
| **US8.2** | Room & overall occupancy rate | `rules.calculateOccupancy`, `analyticsService`, `GerantOccupancyPage` | `rules.test.ts` & `services.test.ts` |
| **US9.3** | Cancel future unpaid reservation | `reservationsService.cancelReservation`, `ClientReservationsPage` | `services.test.ts` (refuses if paid) |

---

## 9. Risk Mitigations & Subtle Edge Cases to Watch During Implementation

1. **Vitest `crypto.subtle` availability:** In Node-backed `jsdom` environments, ensure `vitest.setup.ts` exposes `globalThis.crypto` cleanly (`node:crypto` `webcrypto` fallback if `crypto.subtle` is undefined).
2. **Midnight / timezone off-by-one bugs:** Never parse `YYYY-MM-DD` with `new Date("2026-12-01")` (which defaults to UTC and shifts days in negative/positive timezones). Always format local calendar dates explicitly with `getFullYear()`, `getMonth() + 1`, `getDate()`.
3. **Deleting a room with historical reservations:** Allow deletion only when zero *active future* reservations exist, and preserve `roomNameSnapshot` + `roomTypeSnapshot` on existing reservations so past schedules, occupancy logs (or active-room filtering), and receipts never render `"undefined"`.
4. **Seed data consistency:** Have `seed.ts` validate every seeded reservation through `validateReservation()` during tests so a date-shift bug never produces broken initial schedules.
5. **No role-switcher shortcut:** Keep demo credentials inside a collapsible panel on `LoginPage` only; enforce real form login and strict route guards everywhere else.
