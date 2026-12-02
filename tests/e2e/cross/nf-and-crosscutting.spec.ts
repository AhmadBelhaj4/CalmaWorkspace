import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { freezeClock, loginAs, resetData, type TestRole } from '../helpers';

const ALL_ROUTES = [
  '/client/rechercher',
  '/client/reservations',
  '/client/paiements',
  '/client/profil',
  '/gerant/occupation',
  '/gerant/salles',
  '/gerant/regles-tarifs',
  '/gerant/comptes',
  '/gerant/reservations',
  '/suivi/planning',
  '/paiement/encaissements',
  '/paiement/historique',
];

const ALLOWED_BY_ROLE: Record<TestRole, string[]> = {
  client: [
    '/client/rechercher',
    '/client/reservations',
    '/client/paiements',
    '/client/profil',
  ],
  client2: [
    '/client/rechercher',
    '/client/reservations',
    '/client/paiements',
    '/client/profil',
  ],
  gerant: [
    '/gerant/occupation',
    '/gerant/salles',
    '/gerant/regles-tarifs',
    '/gerant/comptes',
    '/gerant/reservations',
  ],
  agent_suivi: ['/suivi/planning'],
  agent_paiement: ['/paiement/encaissements', '/paiement/historique'],
};

test.describe('L4 & Non-Functional Cross-Cutting Verification', () => {
  test.beforeEach(async ({ page }) => {
    await freezeClock(page, '2026-12-01T10:00:00');
    await resetData(page);
  });

  for (const role of ['client', 'gerant', 'agent_suivi', 'agent_paiement'] as TestRole[]) {
    test(`SEC-MATRIX-${role} Role access matrix across all 12 routes`, async ({ page }) => {
      await loginAs(page, role);
      for (const route of ALL_ROUTES) {
        await page.goto(route, { waitUntil: 'domcontentloaded' });
        if (ALLOWED_BY_ROLE[role].includes(route)) {
          await expect(page).toHaveURL(new RegExp(route));
          await expect(page.locator('h1')).not.toContainText('Accès refusé');
        } else {
          await expect(page).toHaveURL(/\/acces-refuse/);
        }
      }
    });
  }

  test('NF1 & NF6 Security & Privacy: no clear-text passwords in localStorage', async ({
    page,
  }) => {
    const rawUsers = await page.evaluate(() =>
      window.localStorage.getItem('calma_ws_v1_users')
    );
    expect(rawUsers).not.toBeNull();
    expect(rawUsers).not.toContain('Password123!');
  });

  test('NF2 & C9 Cross-tab sync: booking in tab 1 updates availability in tab 2', async ({
    context,
    page,
  }) => {
    await loginAs(page, 'client');
    const tab2 = await context.newPage();
    await freezeClock(tab2, '2026-12-01T10:00:00');
    await tab2.goto('/client/rechercher', { waitUntil: 'networkidle' });
    await tab2.fill('#search-date', '2026-12-26');
    await tab2.selectOption('#search-start', '540');
    await tab2.selectOption('#search-end', '660');
    await expect(tab2.locator('article.card:has-text("Cabine Jasmin")')).toContainText('Libre');

    await page.fill('#search-date', '2026-12-26');
    await page.selectOption('#search-start', '540');
    await page.selectOption('#search-end', '660');
    await page.click('article.card:has-text("Cabine Jasmin") button:has-text("Réserver")');
    await page.click('button:has-text("Choisir le créneau")');
    await page.click('button:has-text("Continuer")');
    await page.click('button:has-text("Confirmer la réservation")');
    await page.waitForURL('**/client/reservations', { timeout: 12000 });

    await expect(tab2.locator('article.card:has-text("Cabine Jasmin")')).toContainText(
      'Occupée',
      { timeout: 6000 }
    );
  });

  test('NF3 Performance: availability search median < 3s with 500 injected reservations', async ({
    page,
  }) => {
    await loginAs(page, 'client');
    await page.evaluate(() => {
      const existing = JSON.parse(
        window.localStorage.getItem('calma_ws_v1_reservations') || '[]'
      );
      const extra = [];
      for (let i = 0; i < 500; i += 1) {
        extra.push({ ...existing[0], id: `perf-${i}`, date: '2027-03-01' });
      }
      window.localStorage.setItem(
        'calma_ws_v1_reservations',
        JSON.stringify([...existing, ...extra])
      );
    });

    const timings: number[] = [];
    for (let run = 0; run < 5; run += 1) {
      const t0 = performance.now();
      await page.fill('#search-date', `2026-12-${String(20 + run).padStart(2, '0')}`);
      await page.waitForSelector('article.card', { timeout: 10000 });
      timings.push(performance.now() - t0);
    }
    timings.sort((a, b) => a - b);
    console.log(`NF3_PERF_500_BOOKINGS median=${Math.round(timings[2])}ms max=${Math.round(timings[4])}ms`);
    expect(timings[2]).toBeLessThan(3000);
  });

  test('C1, C2 & C6 Persistence, Demo Reset, and Malformed Storage Recovery', async ({
    page,
  }) => {
    await page.evaluate(() => {
      window.localStorage.setItem('calma_ws_v1_rooms', '{broken-json');
    });
    await loginAs(page, 'client');
    await expect(page.locator('h1')).toContainText('Disponibilités');
    await page.click('button:has-text("Réinitialiser les données de démo")');
    await page.waitForURL('**/connexion', { timeout: 12000 });
  });

  test('C7 & C8 Accessibility (axe-core across login, search, drawer, payment, planning) + Console Hygiene', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });

    const allViolations: Array<{ screen: string; id: string; impact: string }> = [];
    const scan = async (screen: string) => {
      const res = await new AxeBuilder({ page }).analyze();
      for (const v of res.violations) {
        if (['serious', 'critical'].includes(v.impact ?? '')) {
          allViolations.push({ screen, id: v.id, impact: v.impact ?? 'serious' });
        }
      }
    };

    // 1. Login
    await page.goto('/connexion', { waitUntil: 'networkidle' });
    await scan('login');

    // 2. Search + 3. Booking Drawer
    await loginAs(page, 'client');
    await page.fill('#search-date', '2026-12-20');
    await expect(page.locator('article.card').first()).toBeVisible();
    await scan('search');
    await page.locator('button:has-text("Réserver")').first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await scan('booking-drawer');
    await page.click('button[aria-label="Fermer le panneau"]');

    // 4. Payment
    await page.evaluate(() => window.localStorage.removeItem('calma_ws_v1_session'));
    await loginAs(page, 'agent_paiement');
    await expect(page.locator('table')).toBeVisible();
    await scan('payment');

    // 5. Planning
    await page.evaluate(() => window.localStorage.removeItem('calma_ws_v1_session'));
    await loginAs(page, 'agent_suivi');
    await expect(page.locator('article.card').first()).toBeVisible();
    await scan('planning');

    console.log('AXE_VIOLATIONS:', JSON.stringify(allViolations));
    expect(errors).toEqual([]);
    expect(allViolations).toEqual([]);
  });

  test('NF4 & C10 Responsive check at current project viewport', async ({ page }) => {
    await loginAs(page, 'gerant');
    await page.goto('/gerant/occupation', { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(overflow).toBe(false);
  });
});
