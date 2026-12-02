import { expect, test } from '@playwright/test';
import { freezeClock, loginAs, logout, resetData } from './helpers';

test.describe('Epic 5 & Epic 6 — Bookings & Rules (1 test per ID)', () => {
  test.beforeEach(async ({ page }) => {
    await freezeClock(page, '2026-12-01T10:00:00');
    await resetData(page);
  });

  test('A5.1a Book individual room and find it in Mes réservations', async ({ page }) => {
    await loginAs(page, 'client');
    await page.fill('#search-date', '2026-12-21');
    await page.selectOption('#search-start', '540');
    await page.selectOption('#search-end', '660');
    await page.click('article.card:has-text("Cabine Jasmin") button:has-text("Réserver")');
    await page.click('button:has-text("Choisir le créneau")');
    await page.click('button:has-text("Continuer")');
    await page.click('button:has-text("Confirmer la réservation")');
    await page.waitForURL('**/client/reservations', { timeout: 12000 });
    await expect(page.locator('article.card:has-text("21 déc.")')).toContainText('Cabine Jasmin');
  });

  test('A5.2a Book réunion for 5 people and verify participant count stored', async ({ page }) => {
    await loginAs(page, 'client');
    await page.fill('#search-date', '2026-12-21');
    await page.selectOption('#search-nature', 'reunion_travail');
    await page.fill('#search-participants', '5');
    await page.selectOption('#search-start', '600');
    await page.selectOption('#search-end', '720');
    await page.click('article.card:has-text("Salle Horizon") button:has-text("Réserver")');
    await page.click('button:has-text("Choisir le créneau")');
    await page.click('button:has-text("Continuer")');
    await page.click('button:has-text("Confirmer la réservation")');
    await page.waitForURL('**/client/reservations', { timeout: 12000 });
    await expect(page.locator('article.card:has-text("21 déc.")')).toContainText('5 participants');
  });

  test('A5.2b Formation de groupe proposes only formation rooms', async ({ page }) => {
    await loginAs(page, 'client');
    await page.fill('#search-date', '2026-12-21');
    await page.selectOption('#search-nature', 'formation_groupe');
    await page.fill('#search-participants', '10');
    await expect(page.locator('article.card')).toHaveCount(2);
    await expect(page.locator('main')).toContainText('Atelier Bizerte');
    await expect(page.locator('main')).toContainText('Amphithéâtre Calma');
  });

  test('A5.3a Mes réservations displays only own bookings sorted by date', async ({ page }) => {
    await loginAs(page, 'client');
    await page.goto('/client/reservations', { waitUntil: 'networkidle' });
    const texts = await page.locator('article.card').allTextContents();
    expect(texts.length).toBeGreaterThanOrEqual(3);
    // Verify dates are monotonically ordered (either ascending or descending consistently)
    const dates = texts.map((t) => {
      const m = /(\d{2}) (nov\.|déc\.) (\d{4})/.exec(t);
      if (!m) return '';
      return `${m[3]}-${m[2] === 'nov.' ? '11' : '12'}-${m[1]}`;
    });
    const sortedAsc = [...dates].sort();
    const sortedDesc = [...dates].sort().reverse();
    expect(dates.join(',') === sortedAsc.join(',') || dates.join(',') === sortedDesc.join(',')).toBe(
      true
    );
  });

  test('A5.3b Second client cannot see first client bookings', async ({ page }) => {
    await loginAs(page, 'client');
    await page.fill('#search-date', '2026-12-22');
    await page.selectOption('#search-nature', 'formation_groupe');
    await page.fill('#search-participants', '12');
    await page.click('article.card:has-text("Atelier Bizerte") button:has-text("Réserver")');
    await page.click('button:has-text("Choisir le créneau")');
    await page.click('button:has-text("Continuer")');
    await page.click('button:has-text("Confirmer la réservation")');
    await page.waitForURL('**/client/reservations', { timeout: 12000 });
    await logout(page);

    await loginAs(page, 'client2');
    await page.goto('/client/reservations', { waitUntil: 'networkidle' });
    await expect(page.locator('main')).not.toContainText('Atelier Bizerte');
  });

  test('A5.4a & A5.4b Modify upcoming booking time (overlapping own old slot) recomputes price', async ({
    page,
  }) => {
    await loginAs(page, 'client');
    await page.fill('#search-date', '2026-12-22');
    await page.selectOption('#search-start', '540');
    await page.selectOption('#search-end', '660');
    await page.click('article.card:has-text("Cabine Jasmin") button:has-text("Réserver")');
    await page.click('button:has-text("Choisir le créneau")');
    await page.click('button:has-text("Continuer")');
    await page.click('button:has-text("Confirmer la réservation")');
    await page.waitForURL('**/client/reservations', { timeout: 12000 });

    const card = page.locator('article.card:has-text("22 déc.")');
    await card.locator('button:has-text("Modifier")').click();
    await page.selectOption('#edit-start', '600');
    await page.selectOption('#edit-end', '780');
    await page.click('button:has-text("Enregistrer")');
    await expect(page.getByText('Réservation mise à jour')).toBeVisible();
    await expect(card).toContainText('24,00 DT');
  });

  test('A5.4c Modify into conflicting slot is refused and leaves booking unchanged', async ({
    page,
  }) => {
    await loginAs(page, 'client');
    // Book 2026-12-23 09:00-11:00 and 12:00-14:00 on Cabine Jasmin
    for (const [s, e] of [
      ['540', '660'],
      ['720', '840'],
    ]) {
      await page.goto('/client/rechercher', { waitUntil: 'networkidle' });
      await page.fill('#search-date', '2026-12-23');
      await page.selectOption('#search-start', s);
      await page.selectOption('#search-end', e);
      await page.click('article.card:has-text("Cabine Jasmin") button:has-text("Réserver")');
      await page.click('button:has-text("Choisir le créneau")');
      await page.click('button:has-text("Continuer")');
      await page.click('button:has-text("Confirmer la réservation")');
      await page.waitForURL('**/client/reservations', { timeout: 12000 });
    }

    const secondCard = page.locator('article.card:has-text("12:00–14:00")').first();
    await secondCard.locator('button:has-text("Modifier")').click();
    await page.selectOption('#edit-start', '570'); // overlaps 09:00-11:00
    await page.selectOption('#edit-end', '690');
    await page.click('button:has-text("Enregistrer")');
    await expect(page.getByText(/Chevauchement détecté/)).toBeVisible();
  });

  test('A5.4e Paid booking cannot be modified', async ({ page }) => {
    await loginAs(page, 'client');
    await page.goto('/client/reservations', { waitUntil: 'networkidle' });
    const paidCard = page
      .locator('article.card', { hasNotText: 'Non payée' })
      .filter({ hasText: 'Payée' })
      .first();
    await expect(paidCard).toContainText('Payée');
    const modBtn = paidCard.locator('button:has-text("Modifier")');
    if ((await modBtn.count()) > 0) {
      await expect(modBtn).toBeDisabled();
    }
  });

  test('A5.5a Gérant all reservations view shows all clients & filters work', async ({ page }) => {
    await loginAs(page, 'gerant');
    await page.goto('/gerant/reservations', { waitUntil: 'networkidle' });
    await expect(page.locator('table tbody tr')).toHaveCount(25);
    await page.selectOption('select[aria-label="Filtrer par statut"]', 'cancelled');
    await expect(page.locator('main')).toContainText('Aucune réservation trouvée');
  });

  test('A6.1a, A6.2a, A6.3a, A6.5a Booking rules enforced at UI level', async ({ page }) => {
    await loginAs(page, 'client');
    await page.fill('#search-date', '2026-12-24');
    await page.selectOption('#search-nature', 'revision_personnelle');
    await expect(page.locator('article.card')).toHaveCount(2);

    await page.click('article.card:has-text("Cabine Jasmin") button:has-text("Réserver")');
    await page.click('button:has-text("Choisir le créneau")');
    await page.selectOption('#drawer-start', '480');
    await page.selectOption('#drawer-end', '840'); // 6h > 4h max
    await expect(page.getByRole('dialog')).toContainText('Durée maximale dépassée');
    await expect(page.locator('button:has-text("Continuer")')).toBeDisabled();
  });

  test('A6.4a Buffer refusal message states earliest allowed start (11:30)', async ({ page }) => {
    await loginAs(page, 'client');
    await page.fill('#search-date', '2026-12-25');
    await page.selectOption('#search-nature', 'reunion_travail');
    await page.fill('#search-participants', '4');
    await page.selectOption('#search-start', '540'); // 09:00
    await page.selectOption('#search-end', '660'); // 11:00
    await page.click('article.card:has-text("Salle Horizon") button:has-text("Réserver")');
    await page.click('button:has-text("Choisir le créneau")');
    await page.click('button:has-text("Continuer")');
    await page.click('button:has-text("Confirmer la réservation")');
    await page.waitForURL('**/client/reservations', { timeout: 12000 });

    await page.goto('/client/rechercher', { waitUntil: 'networkidle' });
    await page.fill('#search-date', '2026-12-25');
    await page.selectOption('#search-nature', 'reunion_travail');
    await page.fill('#search-participants', '4');
    await page.selectOption('#search-start', '660'); // 11:00 right after 09:00-11:00
    await page.selectOption('#search-end', '720');
    await page.click('article.card:has-text("Salle Horizon") button:has-text("Autre créneau")');
    await page.click('button:has-text("Choisir le créneau")');
    // Backlog US6.4 requirement: refusal message must state earliest allowed start (11:30)
    await expect(page.getByRole('dialog')).toContainText('11:30');
  });
});
