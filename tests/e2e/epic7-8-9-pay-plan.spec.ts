import { expect, test } from '@playwright/test';
import { freezeClock, loginAs, logout, resetData } from './helpers';

test.describe('Epic 7, 8 & 9 — Pricing, Payments, Planning, Occupancy & Cancel (1 test per ID)', () => {
  test.beforeEach(async ({ page }) => {
    await freezeClock(page, '2026-12-01T10:00:00');
    await resetData(page);
  });

  test('A7.1a Gérant sets hourly & daily rates and next calculation uses them', async ({ page }) => {
    await loginAs(page, 'gerant');
    await page.goto('/gerant/regles-tarifs', { waitUntil: 'networkidle' });
    await page.fill('input[aria-label="Tarif horaire Réunion"]', '30');
    await page.fill('input[aria-label="Tarif journée Réunion"]', '160');
    await page.click('button:has-text("Enregistrer les tarifs")');
    await expect(page.getByText('Tarifs enregistrés')).toBeVisible();
    await logout(page);

    await loginAs(page, 'client');
    await page.fill('#search-date', '2026-12-24');
    await page.selectOption('#search-nature', 'reunion_travail');
    await page.fill('#search-participants', '4');
    await page.selectOption('#search-start', '540');
    await page.selectOption('#search-end', '720'); // 3h * 30 = 90 DT
    await expect(page.locator('article.card:has-text("Salle Carthage")')).toContainText('90,00 DT');
  });

  test('A7.1b Negative rate is blocked from saving', async ({ page }) => {
    await loginAs(page, 'gerant');
    await page.goto('/gerant/regles-tarifs', { waitUntil: 'networkidle' });
    const input = page.locator('input[aria-label="Tarif horaire Réunion"]');
    await input.fill('-5');
    await page.click('button:has-text("Enregistrer les tarifs")');
    const isInvalid = await input.evaluate((el: HTMLInputElement) => !el.checkValidity());
    expect(isInvalid).toBe(true);
  });

  test('A7.2a Price for 3h and Journée complète matches configured rates', async ({ page }) => {
    await loginAs(page, 'client');
    await page.fill('#search-date', '2026-12-24');
    await page.selectOption('#search-nature', 'reunion_travail');
    await page.fill('#search-participants', '4');
    await page.selectOption('#search-start', '540');
    await page.selectOption('#search-end', '720'); // 3h * 25 = 75 DT
    await expect(page.locator('article.card:has-text("Salle Carthage")')).toContainText('75,00 DT');

    await page.click('label[for="search-fullday"]');
    await expect(page.locator('article.card:has-text("Salle Carthage")')).toContainText('150,00 DT');
  });

  test('A7.2b Price caps at dailyRate when hours * hourlyRate > dailyRate', async ({ page }) => {
    await loginAs(page, 'gerant');
    await page.goto('/gerant/regles-tarifs', { waitUntil: 'networkidle' });
    await page.fill('input[aria-label="Tarif horaire Réunion"]', '50');
    await page.fill('input[aria-label="Tarif journée Réunion"]', '150');
    await page.click('button:has-text("Enregistrer les tarifs")');
    await expect(page.getByText('Tarifs enregistrés')).toBeVisible();
    await logout(page);

    await loginAs(page, 'client');
    await page.fill('#search-date', '2026-12-24');
    await page.selectOption('#search-nature', 'reunion_travail');
    await page.fill('#search-participants', '4');
    await page.selectOption('#search-start', '480');
    await page.selectOption('#search-end', '720'); // 4h * 50 = 200 -> capped at 150 DT
    await expect(page.locator('article.card:has-text("Salle Carthage")')).toContainText('150,00 DT');
  });

  test('A7.2c Changing duration in booking drawer updates price live before confirming', async ({
    page,
  }) => {
    await loginAs(page, 'client');
    await page.fill('#search-date', '2026-12-24');
    await page.selectOption('#search-start', '540');
    await page.selectOption('#search-end', '660'); // 2h = 16 DT
    await page.click('article.card:has-text("Cabine Jasmin") button:has-text("Réserver")');
    await page.click('button:has-text("Choisir le créneau")');
    await page.selectOption('#drawer-end', '720'); // 3h = 24 DT
    await page.click('button:has-text("Continuer")');
    await expect(page.getByRole('dialog')).toContainText('24,00 DT');
  });

  test('A7.3a & A7.4a Record payment and issue unique receipt', async ({ page }) => {
    await loginAs(page, 'agent_paiement');
    await page.locator('button:has-text("Encaisser")').first().click();
    await page.selectOption('#pay-method', 'especes');
    await page.click('button:has-text("Valider et émettre le reçu")');
    await expect(page.getByRole('dialog')).toContainText('REC-');
    await expect(page.getByRole('dialog')).toContainText('Espèces');
  });

  test('A7.3b Wrong payment amount is refused', async ({ page }) => {
    await loginAs(page, 'agent_paiement');
    await page.locator('button:has-text("Encaisser")').first().click();
    await page.fill('#pay-amount', '1');
    await page.click('button:has-text("Valider et émettre le reçu")');
    await expect(page.getByText(/doit correspondre/)).toBeVisible();
  });

  test('A7.4b Print preview renders receipt cleanly on A5', async ({ page }) => {
    await loginAs(page, 'agent_paiement');
    await page.goto('/paiement/historique', { waitUntil: 'networkidle' });
    await page.locator('button:has-text("Imprimer")').first().click();
    await page.emulateMedia({ media: 'print' });
    await page.screenshot({ path: 'reports/evidence/A7.4b-print.png', fullPage: true });
    await expect(page.locator('.print-only-container')).toBeVisible();
  });

  test('A7.5a Payment history filters work', async ({ page }) => {
    await loginAs(page, 'agent_paiement');
    await page.goto('/paiement/historique', { waitUntil: 'networkidle' });
    await page.selectOption('select[aria-label="Filtrer par méthode"]', 'carte');
    await page.fill('input[aria-label="Rechercher par reçu, client ou salle"]', 'REC-');
    await expect(page.locator('table tbody tr').first()).toContainText('Carte bancaire');
  });

  test('A7.6a Client views own payments and receipts', async ({ page }) => {
    await loginAs(page, 'client');
    await page.goto('/client/paiements', { waitUntil: 'networkidle' });
    await expect(page.locator('table tbody tr').first()).toContainText('REC-');
  });

  test('A8.1a & A8.1b Suivi schedule sorted and shows empty state on empty day', async ({
    page,
  }) => {
    await loginAs(page, 'agent_suivi');
    await page.waitForSelector('article.card', { timeout: 10000 });
    const times = await page.locator('article.card span.mono').allTextContents();
    for (let i = 1; i < times.length; i += 1) {
      expect(times[i] >= times[i - 1]).toBe(true);
    }
    await page.fill('input[type="date"]', '2027-01-15');
    await expect(page.locator('main')).toContainText('Aucune réservation pour cette date');
  });

  test('A8.2a & A8.2b Occupancy rate matches baseline and updates after new booking', async ({
    page,
  }) => {
    await loginAs(page, 'gerant');
    await page.goto('/gerant/occupation', { waitUntil: 'networkidle' });
    await expect(page.locator('main')).toContainText('10.9 %');
    await logout(page);

    await loginAs(page, 'client');
    await page.fill('#search-date', '2026-12-02');
    await page.selectOption('#search-start', '960');
    await page.selectOption('#search-end', '1200');
    await page.click('article.card:has-text("Cabine Jasmin") button:has-text("Réserver")');
    await page.click('button:has-text("Choisir le créneau")');
    await page.click('button:has-text("Continuer")');
    await page.click('button:has-text("Confirmer la réservation")');
    await page.waitForURL('**/client/reservations', { timeout: 12000 });
    await logout(page);

    await loginAs(page, 'gerant');
    await page.goto('/gerant/occupation', { waitUntil: 'networkidle' });
    await expect(page.locator('main')).toContainText('77 h');
  });

  test('A9.3a Cancel unpaid future booking succeeds', async ({ page }) => {
    await loginAs(page, 'client');
    await page.fill('#search-date', '2026-12-27');
    await page.selectOption('#search-start', '540');
    await page.selectOption('#search-end', '660');
    await page.click('article.card:has-text("Cabine Jasmin") button:has-text("Réserver")');
    await page.click('button:has-text("Choisir le créneau")');
    await page.click('button:has-text("Continuer")');
    await page.click('button:has-text("Confirmer la réservation")');
    await page.waitForURL('**/client/reservations', { timeout: 12000 });

    const unpaidCard = page.locator('article.card:has-text("27 déc.")');
    await unpaidCard.locator('button:has-text("Annuler")').click();
    await expect(page.getByText('Réservation annulée')).toBeVisible();
  });

  test('A9.3b Cancel paid future booking is refused', async ({ page }) => {
    await loginAs(page, 'client');
    await page.fill('#search-date', '2026-12-28');
    await page.selectOption('#search-start', '540');
    await page.selectOption('#search-end', '660');
    await page.click('article.card:has-text("Cabine Jasmin") button:has-text("Réserver")');
    await page.click('button:has-text("Choisir le créneau")');
    await page.click('button:has-text("Continuer")');
    await page.click('button:has-text("Confirmer la réservation")');
    await page.waitForURL('**/client/reservations', { timeout: 12000 });
    await logout(page);

    await loginAs(page, 'agent_paiement');
    await page.locator('tr:has-text("28 déc.") button:has-text("Encaisser")').click();
    await page.click('button:has-text("Valider et émettre le reçu")');
    await expect(page.getByRole('dialog')).toContainText('REC-');
    await page.click('button[aria-label="Fermer la fenêtre"]');
    await logout(page);

    await loginAs(page, 'client');
    await page.goto('/client/reservations', { waitUntil: 'networkidle' });
    await page.locator('article.card:has-text("28 déc.") button:has-text("Annuler")').click();
    await expect(page.getByText(/Agent de paiement/)).toBeVisible();
  });
});
