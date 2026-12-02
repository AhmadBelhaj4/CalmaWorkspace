import type { Page } from '@playwright/test';

export type TestRole = 'client' | 'client2' | 'gerant' | 'agent_suivi' | 'agent_paiement';

export const ROLE_EMAILS: Record<TestRole, string> = {
  client: 'amina@calma.tn',
  client2: 'youssef@calma.tn',
  gerant: 'gerant@calma.tn',
  agent_suivi: 'suivi@calma.tn',
  agent_paiement: 'paiement@calma.tn',
};

const TEST_PASSWORD = 'Password123!';

export async function freezeClock(
  page: Page,
  isoDateTime = '2026-12-01T10:00:00'
): Promise<void> {
  await page.clock.install({ time: new Date(isoDateTime) });
  await page.clock.resume();
}

export async function resetData(page: Page): Promise<void> {
  await page.goto('/connexion', { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    window.localStorage.clear();
  });
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
}

export async function loginWithCredentials(
  page: Page,
  email: string,
  password: string
): Promise<void> {
  await page.goto('/connexion', { waitUntil: 'networkidle' });
  await page.fill('#login-email', email);
  await page.fill('#login-password', password);
  await page.click('button[type="submit"]');
}

export async function loginAs(page: Page, role: TestRole): Promise<void> {
  await loginWithCredentials(page, ROLE_EMAILS[role], TEST_PASSWORD);
  await page.waitForURL((url) => !url.pathname.includes('/connexion'), {
    timeout: 12000,
  });
  await page.waitForTimeout(300);
}

export async function logout(page: Page): Promise<void> {
  const desktopLogout = page.locator('button[title="Déconnexion"]');
  if (await desktopLogout.isVisible()) {
    await desktopLogout.click();
  } else {
    await page.locator('button[aria-label="Déconnexion"]').click();
  }
  await page.waitForURL('**/connexion', { timeout: 10000 });
}
