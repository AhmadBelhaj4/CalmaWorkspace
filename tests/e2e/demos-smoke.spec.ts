import { expect, test } from '@playwright/test';
import {
  freezeClock,
  loginAs,
  loginWithCredentials,
  logout,
  resetData,
} from './helpers';

test.describe('Backlog 12 Demos Smoke Suite', () => {
  test.beforeEach(async ({ page }) => {
    await freezeClock(page, '2026-12-01T10:00:00');
    await resetData(page);
  });

  test('DEMO-US1.1 Create student account and log in', async ({ page }) => {
    await page.goto('/inscription', { waitUntil: 'networkidle' });
    await page.fill('#signup-name', 'Sonia Mejri');
    await page.fill('#signup-email', 'sonia.demo@calma.tn');
    await page.selectOption('#signup-profile', 'etudiant');
    await page.fill('#signup-password', 'DemoPass123!');
    await page.fill('#signup-confirm', 'DemoPass123!');
    await page.click('button[type="submit"]');
    await page.waitForURL('**/client/rechercher', { timeout: 12000 });

    await logout(page);
    await loginWithCredentials(page, 'sonia.demo@calma.tn', 'DemoPass123!');
    await page.waitForURL('**/client/rechercher', { timeout: 12000 });
    await expect(page.locator('h1')).toContainText('Disponibilités');
    await page.screenshot({ path: 'reports/evidence/DEMO-US1.1-pass.png', fullPage: true });
  });

  test('DEMO-US2.1 Good credentials succeed; wrong password refused', async ({ page }) => {
    await loginWithCredentials(page, 'amina@calma.tn', 'WrongPass!');
    await expect(page.getByText('Identifiants invalides')).toBeVisible();

    await loginWithCredentials(page, 'amina@calma.tn', 'Password123!');
    await page.waitForURL('**/client/rechercher', { timeout: 12000 });
    await page.screenshot({ path: 'reports/evidence/DEMO-US2.1-pass.png', fullPage: true });
  });

  test('DEMO-US3.1 Gérant adds 6-seat room with projecteur', async ({ page }) => {
    await loginAs(page, 'gerant');
    await page.goto('/gerant/salles', { waitUntil: 'networkidle' });
    await page.click('button:has-text("Ajouter une salle")');
    await page.fill('#room-name', 'Salle Demo 6P');
    await page.selectOption('#room-type', 'multi-personnes');
    await page.fill('#room-cap', '6');
    await page.click('button[aria-pressed]:has-text("Projecteur")');
    await page.click('aside button[type="submit"]');
    await expect(page.locator('table tbody tr:has-text("Salle Demo 6P")')).toContainText('6 places');
    await page.screenshot({ path: 'reports/evidence/DEMO-US3.1-pass.png', fullPage: true });
  });

  test('DEMO-US4.1 Filter 4 people shows only free rooms with capacity >= 4', async ({ page }) => {
    await loginAs(page, 'client');
    await page.fill('#search-date', '2026-12-15');
    await page.selectOption('#search-nature', 'reunion_travail');
    await page.fill('#search-participants', '4');
    await page.selectOption('#search-start', '540');
    await page.selectOption('#search-end', '660');
    await page.waitForSelector('article.card', { timeout: 10000 });
    const count = await page.locator('article.card').count();
    expect(count).toBeGreaterThanOrEqual(4);
    await expect(page.locator('main')).not.toContainText('Cabine Jasmin');
    await page.screenshot({ path: 'reports/evidence/DEMO-US4.1-pass.png', fullPage: true });
  });

  test('DEMO-US5.1 Book individual room and find it in Mes réservations', async ({ page }) => {
    await loginAs(page, 'client');
    await page.fill('#search-date', '2026-12-16');
    await page.selectOption('#search-start', '540');
    await page.selectOption('#search-end', '660');
    await page.waitForSelector('button:has-text("Réserver")', { timeout: 10000 });
    await page.locator('button:has-text("Réserver")').first().click();
    await page.click('button:has-text("Choisir le créneau")');
    await page.click('button:has-text("Continuer")');
    await page.click('button:has-text("Confirmer la réservation")');
    await page.waitForURL('**/client/reservations', { timeout: 12000 });
    await expect(page.locator('main')).toContainText('Cabine Jasmin');
    await page.screenshot({ path: 'reports/evidence/DEMO-US5.1-pass.png', fullPage: true });
  });

  test('DEMO-US5.2 Book réunion for 5 people and verify participant count stored', async ({ page }) => {
    await loginAs(page, 'client');
    await page.fill('#search-date', '2026-12-17');
    await page.selectOption('#search-nature', 'reunion_travail');
    await page.fill('#search-participants', '5');
    await page.selectOption('#search-start', '600');
    await page.selectOption('#search-end', '720');
    await page.waitForSelector('button:has-text("Réserver")', { timeout: 10000 });
    await page.locator('button:has-text("Réserver")').first().click();
    await page.click('button:has-text("Choisir le créneau")');
    await page.click('button:has-text("Continuer")');
    await page.click('button:has-text("Confirmer la réservation")');
    await page.waitForURL('**/client/reservations', { timeout: 12000 });
    await expect(page.locator('main')).toContainText('5 participants');
    await page.screenshot({ path: 'reports/evidence/DEMO-US5.2-pass.png', fullPage: true });
  });

  test('DEMO-US6.1 Overlap slot shows Occupée and blocks booking', async ({ page }) => {
    await loginAs(page, 'client');
    await page.fill('#search-date', '2026-12-18');
    await page.selectOption('#search-nature', 'reunion_travail');
    await page.fill('#search-participants', '4');
    await page.selectOption('#search-start', '540');
    await page.selectOption('#search-end', '660');
    await page.click('article.card:has-text("Salle Horizon") button:has-text("Réserver")');
    await page.click('button:has-text("Choisir le créneau")');
    await page.click('button:has-text("Continuer")');
    await page.click('button:has-text("Confirmer la réservation")');
    await page.waitForURL('**/client/reservations', { timeout: 12000 });

    await page.goto('/client/rechercher', { waitUntil: 'networkidle' });
    await page.fill('#search-date', '2026-12-18');
    await page.selectOption('#search-nature', 'reunion_travail');
    await page.fill('#search-participants', '4');
    await page.selectOption('#search-start', '600');
    await page.selectOption('#search-end', '720');
    await expect(page.locator('article.card:has-text("Salle Horizon")')).toContainText('Occupée');
  });

  test('DEMO-US6.2 10 people excludes 6-seat Salle Horizon', async ({ page }) => {
    await loginAs(page, 'client');
    await page.fill('#search-date', '2026-12-18');
    await page.selectOption('#search-nature', 'reunion_travail');
    await page.fill('#search-participants', '10');
    await expect(page.locator('main')).not.toContainText('Salle Horizon');
  });

  test('DEMO-US6.4 Buffer violation blocked in drawer', async ({ page }) => {
    await loginAs(page, 'client');
    await page.fill('#search-date', '2026-12-18');
    await page.selectOption('#search-nature', 'reunion_travail');
    await page.fill('#search-participants', '4');
    await page.selectOption('#search-start', '540');
    await page.selectOption('#search-end', '660');
    await page.click('article.card:has-text("Salle Horizon") button:has-text("Réserver")');
    await page.click('button:has-text("Choisir le créneau")');
    await page.click('button:has-text("Continuer")');
    await page.click('button:has-text("Confirmer la réservation")');
    await page.waitForURL('**/client/reservations', { timeout: 12000 });

    await page.goto('/client/rechercher', { waitUntil: 'networkidle' });
    await page.fill('#search-date', '2026-12-18');
    await page.selectOption('#search-nature', 'reunion_travail');
    await page.fill('#search-participants', '4');
    await page.selectOption('#search-start', '660');
    await page.selectOption('#search-end', '720');
    await page.click('article.card:has-text("Salle Horizon") button:has-text("Autre créneau")');
    await page.click('button:has-text("Choisir le créneau")');
    await expect(page.getByRole('dialog')).toContainText('indisponible');
    await expect(page.locator('button:has-text("Continuer")')).toBeDisabled();
    await page.screenshot({ path: 'reports/evidence/DEMO-US6.4-pass.png', fullPage: true });
  });

  test('DEMO-US7.2 Price for 3h and Journée complète matches configured rates', async ({ page }) => {
    await loginAs(page, 'client');
    await page.fill('#search-date', '2026-12-19');
    await page.selectOption('#search-nature', 'reunion_travail');
    await page.fill('#search-participants', '4');
    await page.selectOption('#search-start', '540');
    await page.selectOption('#search-end', '720');
    await expect(page.locator('article.card:has-text("Salle Carthage")')).toContainText('75,00 DT');

    await page.click('label[for="search-fullday"]');
    await expect(page.locator('article.card:has-text("Salle Carthage")')).toContainText('150,00 DT');
    await page.screenshot({ path: 'reports/evidence/DEMO-US7.2-pass.png', fullPage: true });
  });

  test('DEMO-US7.3 & DEMO-US7.4 Record payment and generate matching receipt', async ({ page }) => {
    await loginAs(page, 'agent_paiement');
    await page.waitForSelector('button:has-text("Encaisser")', { timeout: 10000 });
    await page.locator('button:has-text("Encaisser")').first().click();
    await page.selectOption('#pay-method', 'carte');
    await page.click('button:has-text("Valider et émettre le reçu")');
    await expect(page.getByRole('dialog')).toContainText('REC-');
    await expect(page.getByRole('dialog')).toContainText('Carte bancaire');
    await page.screenshot({ path: 'reports/evidence/DEMO-US7.4-pass.png', fullPage: true });
  });

  test("DEMO-US8.1 Today's schedule sorted by start time", async ({ page }) => {
    await loginAs(page, 'agent_suivi');
    await page.waitForSelector('article.card', { timeout: 10000 });
    const times = await page.locator('article.card span.mono').allTextContents();
    expect(times.length).toBeGreaterThanOrEqual(4);
    for (let i = 1; i < times.length; i += 1) {
      expect(times[i] >= times[i - 1]).toBe(true);
    }
    await page.screenshot({ path: 'reports/evidence/DEMO-US8.1-pass.png', fullPage: true });
  });
});
