import { expect, test } from '@playwright/test';
import { freezeClock, loginAs, logout, resetData } from './helpers';

test.describe('Epic 3 & Epic 4 — Rooms, Rules & Availability (1 test per ID)', () => {
  test.beforeEach(async ({ page }) => {
    await freezeClock(page, '2026-12-01T10:00:00');
    await resetData(page);
  });

  test('A3.1a Gérant adds 6-seat room with projecteur and row is visible in list', async ({
    page,
  }) => {
    await loginAs(page, 'gerant');
    await page.goto('/gerant/salles', { waitUntil: 'networkidle' });
    await page.click('button:has-text("Ajouter une salle")');
    await page.fill('#room-name', 'Salle A31A');
    await page.selectOption('#room-type', 'multi-personnes');
    await page.fill('#room-cap', '6');
    await page.click('button[aria-pressed]:has-text("Projecteur")');
    await page.click('aside button[type="submit"]');
    const row = page.locator('table tbody tr:has-text("Salle A31A")');
    await expect(row).toBeVisible();
    await expect(row).toContainText('6 places');
    await expect(row).toContainText('Projecteur');
  });

  test('A3.1b Duplicate room name is refused', async ({ page }) => {
    await loginAs(page, 'gerant');
    await page.goto('/gerant/salles', { waitUntil: 'networkidle' });
    await page.click('button:has-text("Ajouter une salle")');
    await page.fill('#room-name', 'Cabine Jasmin');
    await page.click('aside button[type="submit"]');
    await expect(page.getByText('Une salle porte déjà ce nom')).toBeVisible();
  });

  test('A3.2a Edit room capacity reflects in list and client search', async ({ page }) => {
    await loginAs(page, 'gerant');
    await page.goto('/gerant/salles', { waitUntil: 'networkidle' });
    await page.click('tr:has-text("Salle Médina") button:has-text("Modifier")');
    await page.fill('#room-cap', '5');
    await page.click('aside button[type="submit"]');
    await expect(page.locator('tr:has-text("Salle Médina")')).toContainText('5 places');
    await logout(page);

    await loginAs(page, 'client');
    await page.fill('#search-date', '2026-12-20');
    await page.selectOption('#search-nature', 'reunion_travail');
    await page.fill('#search-participants', '5');
    await expect(page.locator('article.card:has-text("Salle Médina")')).toBeVisible();
  });

  test('A3.3a Delete room with no future bookings succeeds', async ({ page }) => {
    await loginAs(page, 'gerant');
    await page.goto('/gerant/salles', { waitUntil: 'networkidle' });
    await page.click('button:has-text("Ajouter une salle")');
    await page.fill('#room-name', 'Salle Temporaire');
    await page.selectOption('#room-type', 'reunion');
    await page.fill('#room-cap', '10');
    await page.click('aside button[type="submit"]');
    await expect(page.locator('table')).toContainText('Salle Temporaire');
    await page.click('button[aria-label="Supprimer Salle Temporaire"]');
    await expect(page.locator('table')).not.toContainText('Salle Temporaire');
  });

  test('A3.3b Delete room with future bookings is refused with explanation', async ({ page }) => {
    await loginAs(page, 'gerant');
    await page.goto('/gerant/salles', { waitUntil: 'networkidle' });
    await page.click('button[aria-label="Supprimer Cabine Jasmin"]');
    await expect(page.getByText(/réservation\(s\) à venir/)).toBeVisible();
    await expect(page.locator('table')).toContainText('Cabine Jasmin');
  });

  test('A3.4a Rules update propagates to client search', async ({ page }) => {
    await loginAs(page, 'gerant');
    await page.goto('/gerant/regles-tarifs', { waitUntil: 'networkidle' });
    await page.fill('#buffer-min', '60');
    await page.click('button:has-text("Enregistrer les règles")');
    await expect(page.getByText('Règles de réservation mises à jour')).toBeVisible();
    await logout(page);

    await loginAs(page, 'client');
    await expect(page.locator('main')).toContainText('Temps de battement 60 min');
  });

  test('A3.4b Closing before opening is refused', async ({ page }) => {
    await loginAs(page, 'gerant');
    await page.goto('/gerant/regles-tarifs', { waitUntil: 'networkidle' });
    await page.selectOption('#open-start', '1080');
    await page.selectOption('#open-end', '600');
    await page.click('button:has-text("Enregistrer les règles")');
    await expect(page.getByText(/fermeture/)).toBeVisible();
  });

  test('A4.1a Date, slot and 4 people shows only free rooms with capacity >= 4', async ({
    page,
  }) => {
    await loginAs(page, 'client');
    await page.fill('#search-date', '2026-12-20');
    await page.selectOption('#search-nature', 'reunion_travail');
    await page.fill('#search-participants', '4');
    await page.selectOption('#search-start', '540');
    await page.selectOption('#search-end', '660');
    await expect(page.locator('article.card').first()).toBeVisible();
    await expect(page.locator('main')).not.toContainText('Cabine Jasmin');
  });

  test('A4.1b Empty state offers next step when no room matches', async ({ page }) => {
    await loginAs(page, 'client');
    await page.click('button[aria-pressed]:has-text("Projecteur")');
    await page.click('button[aria-pressed]:has-text("Visioconférence")');
    await expect(page.locator('main')).toContainText('Aucune salle compatible');
    await expect(page.locator('button:has-text("Réinitialiser les équipements")')).toBeVisible();
  });

  test('A4.2a Room details modal shows capacity, type and equipment', async ({ page }) => {
    await loginAs(page, 'client');
    await page.fill('#search-date', '2026-12-20');
    await page.selectOption('#search-nature', 'reunion_travail');
    await page.click('article.card:has-text("Salle Carthage") button:has-text("Détails")');
    await expect(page.getByRole('dialog')).toContainText('Visioconférence');
    await expect(page.getByRole('dialog')).toContainText('8 places');
  });

  test('A4.3a Equipment & type filters narrow results and reset restores all', async ({ page }) => {
    await loginAs(page, 'client');
    await page.fill('#search-date', '2026-12-20');
    await page.selectOption('#search-nature', 'reunion_travail');
    await page.click('button[aria-pressed]:has-text("Projecteur")');
    await page.click('button[aria-pressed]:has-text("Visioconférence")');
    await expect(page.locator('article.card')).toHaveCount(1);
    await expect(page.locator('article.card')).toContainText('Salle Sidi Bou');

    await page.click('button[aria-pressed]:has-text("Projecteur")');
    await page.click('button[aria-pressed]:has-text("Visioconférence")');
    await expect(page.locator('article.card')).toHaveCount(4);
  });
});
