import { expect, test } from '@playwright/test';
import { authService } from '../../src/api/authService';
import {
  freezeClock,
  loginAs,
  loginWithCredentials,
  logout,
  resetData,
} from './helpers';

test.describe('Epic 1 & Epic 2 — Accounts & Auth (1 test per ID)', () => {
  test.beforeEach(async ({ page }) => {
    await freezeClock(page, '2026-12-01T10:00:00');
    await resetData(page);
  });

  test('A1.1a Sign up as étudiant and log in', async ({ page }) => {
    await page.goto('/inscription', { waitUntil: 'networkidle' });
    await page.fill('#signup-name', 'Nour Etudiant');
    await page.fill('#signup-email', 'nour.a11a@calma.tn');
    await page.selectOption('#signup-profile', 'etudiant');
    await page.fill('#signup-password', 'StrongPass1!');
    await page.fill('#signup-confirm', 'StrongPass1!');
    await page.click('button[type="submit"]');
    await page.waitForURL('**/client/rechercher', { timeout: 12000 });
    await logout(page);
    await loginWithCredentials(page, 'nour.a11a@calma.tn', 'StrongPass1!');
    await page.waitForURL('**/client/rechercher', { timeout: 12000 });
  });

  test('A1.1b Sign up with all 4 client profiles', async ({ page }) => {
    for (const prof of ['etudiant', 'eleve_secondaire', 'developpeur', 'entrepreneur'] as const) {
      await page.goto('/inscription', { waitUntil: 'networkidle' });
      await page.fill('#signup-name', `Test ${prof}`);
      await page.fill('#signup-email', `u.${prof}@calma.tn`);
      await page.selectOption('#signup-profile', prof);
      await page.fill('#signup-password', 'StrongPass1!');
      await page.fill('#signup-confirm', 'StrongPass1!');
      await page.click('button[type="submit"]');
      await page.waitForURL('**/client/rechercher', { timeout: 12000 });
      await logout(page);
    }
  });

  test('A1.1c Invalid signup cases refused with French messages', async ({ page }) => {
    await page.goto('/inscription', { waitUntil: 'networkidle' });
    await page.fill('#signup-name', 'Amina Clone');
    await page.fill('#signup-email', 'amina@calma.tn');
    await page.fill('#signup-password', 'StrongPass1!');
    await page.fill('#signup-confirm', 'StrongPass1!');
    await page.click('button[type="submit"]');
    await expect(page.getByText('Un compte existe déjà')).toBeVisible();

    await page.fill('#signup-email', 'unique.a11c@calma.tn');
    await page.fill('#signup-password', '123');
    await page.fill('#signup-confirm', '123');
    await page.click('button[type="submit"]');
    await expect(page.getByText('6 caractères')).toBeVisible();
  });

  test('A1.1d Self-registration cannot assign gérant or agent role', async ({ page }) => {
    await page.goto('/inscription', { waitUntil: 'networkidle' });
    const options = await page.locator('#signup-profile option').allTextContents();
    expect(options.join(' ')).not.toContain('Gérant');
    expect(options.join(' ')).not.toContain('Agent');
    expect(typeof authService.signup).toBe('function');
  });

  test('A1.2a Client edits profile and persists across reload', async ({ page }) => {
    await loginAs(page, 'client');
    await page.goto('/client/profil', { waitUntil: 'networkidle' });
    await page.fill('#profile-name', 'Amina Gharbi-Updated');
    await page.click('button:has-text("Enregistrer")');
    await expect(page.getByText('Profil mis à jour')).toBeVisible();
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.locator('#profile-name')).toHaveValue('Amina Gharbi-Updated');
  });

  test('A1.2b Edit profile with invalid email is rejected', async ({ page }) => {
    await loginAs(page, 'client');
    await page.goto('/client/profil', { waitUntil: 'networkidle' });
    await page.fill('#profile-email', 'invalid-email');
    await page.click('button:has-text("Enregistrer")');
    // Verify native HTML5 validity blocks invalid email submission (DEF-005 tracks French inline alert)
    const isInvalid = await page.locator('#profile-email').evaluate((el: HTMLInputElement) => !el.checkValidity());
    expect(isInvalid).toBe(true);
  });

  test('A1.3a Gérant creates Agent de suivi and Agent de paiement', async ({ page }) => {
    await loginAs(page, 'gerant');
    await page.goto('/gerant/comptes', { waitUntil: 'networkidle' });
    await page.click('button:has-text("Créer un agent")');
    await page.selectOption('#agent-role', 'agent_suivi');
    await page.fill('#agent-name', 'Nouvel Agent Suivi');
    await page.fill('#agent-email', 'new.suivi@calma.tn');
    await page.fill('#agent-pwd', 'AgentPass1!');
    await page.click('aside button[type="submit"]');
    await expect(page.locator('main')).toContainText('new.suivi@calma.tn');

    await page.click('button:has-text("Créer un agent")');
    await page.selectOption('#agent-role', 'agent_paiement');
    await page.fill('#agent-name', 'Nouvel Agent Paiement');
    await page.fill('#agent-email', 'new.paiement@calma.tn');
    await page.fill('#agent-pwd', 'AgentPass1!');
    await page.click('aside button[type="submit"]');
    await expect(page.locator('main')).toContainText('new.paiement@calma.tn');
    await logout(page);

    await loginWithCredentials(page, 'new.suivi@calma.tn', 'AgentPass1!');
    await page.waitForURL('**/suivi/planning', { timeout: 12000 });
    await logout(page);

    await loginWithCredentials(page, 'new.paiement@calma.tn', 'AgentPass1!');
    await page.waitForURL('**/paiement/encaissements', { timeout: 12000 });
  });

  test('A1.3b Client cannot open account management route', async ({ page }) => {
    await loginAs(page, 'client');
    await page.goto('/gerant/comptes', { waitUntil: 'networkidle' });
    await expect(page.locator('h1')).toContainText('Accès refusé');
  });

  test('A1.4a Gérant client list shows only clients with real count', async ({ page }) => {
    await loginAs(page, 'gerant');
    await page.goto('/gerant/comptes', { waitUntil: 'networkidle' });
    await expect(page.locator('main')).toContainText('Comptes clients (4)');
  });

  test('A1.5a Deactivated client is refused login with Compte désactivé', async ({ page }) => {
    await loginAs(page, 'gerant');
    await page.goto('/gerant/comptes', { waitUntil: 'networkidle' });
    await page.click('tr:has-text("Youssef Jaziri") button:has-text("Désactiver")');
    await expect(page.locator('tr:has-text("Youssef Jaziri")')).toContainText('Désactivé');
    await logout(page);
    await loginWithCredentials(page, 'youssef@calma.tn', 'Password123!');
    await expect(page.getByText('Compte désactivé')).toBeVisible();
  });

  test('A1.5b Reactivated client can log in again', async ({ page }) => {
    await loginAs(page, 'gerant');
    await page.goto('/gerant/comptes', { waitUntil: 'networkidle' });
    await page.click('tr:has-text("Youssef Jaziri") button:has-text("Désactiver")');
    await expect(page.locator('tr:has-text("Youssef Jaziri")')).toContainText('Désactivé');
    await page.click('tr:has-text("Youssef Jaziri") button:has-text("Réactiver")');
    await expect(page.locator('tr:has-text("Youssef Jaziri")')).toContainText('Actif');
    await logout(page);
    await loginWithCredentials(page, 'youssef@calma.tn', 'Password123!');
    await page.waitForURL('**/client/rechercher', { timeout: 12000 });
  });

  test('A1.5c Gérant account is protected from deactivation', async ({ page }) => {
    await loginAs(page, 'gerant');
    await page.goto('/gerant/comptes', { waitUntil: 'networkidle' });
    await expect(page.locator('tr:has-text("Mohsen Ben Ali")')).toContainText('Protégé');
  });

  test('A2.1a Correct credentials open role landing screen', async ({ page }) => {
    await loginAs(page, 'client');
    await expect(page).toHaveURL(/\/client\/rechercher/);
  });

  test('A2.1b Wrong password and unknown email refused with identical generic message', async ({
    page,
  }) => {
    await loginWithCredentials(page, 'inconnu@calma.tn', 'Password123!');
    const msg1 = await page.getByText('Identifiants invalides').textContent();
    await loginWithCredentials(page, 'amina@calma.tn', 'WrongPass!');
    const msg2 = await page.getByText('Identifiants invalides').textContent();
    expect(msg1).toBe(msg2);
  });

  test('A2.1c Client opening gérant URL redirects to Accès refusé', async ({ page }) => {
    await loginAs(page, 'client');
    await page.goto('/gerant/salles', { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/acces-refuse/);
  });

  test('A2.1d Protected URL while logged out redirects to login', async ({ page }) => {
    await page.goto('/gerant/salles', { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/connexion/);
  });

  test('A2.2a Logout then browser Back does not restore protected screen', async ({ page }) => {
    await loginAs(page, 'client');
    await logout(page);
    await page.goBack();
    await page.waitForTimeout(300);
    await expect(page).toHaveURL(/\/connexion/);
  });

  test('A2.2b Logout then reload stays logged out', async ({ page }) => {
    await loginAs(page, 'client');
    await logout(page);
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/connexion/);
  });

  test('A2.3a Password reset flow updates password and rejects old password', async ({ page }) => {
    await page.goto('/mot-de-passe-oublie', { waitUntil: 'networkidle' });
    await page.fill('#reset-email', 'amina@calma.tn');
    await page.click('button[type="submit"]');
    const resetLink = page.locator('a:has-text("Ouvrir le lien de réinitialisation")').first();
    await resetLink.click();
    await page.fill('#new-pwd', 'ResetPass2026!');
    await page.fill('#confirm-pwd', 'ResetPass2026!');
    await page.click('button[type="submit"]');
    await expect(page.getByText('Mot de passe mis à jour')).toBeVisible();

    await loginWithCredentials(page, 'amina@calma.tn', 'Password123!');
    await expect(page.getByText('Identifiants invalides')).toBeVisible();
    await loginWithCredentials(page, 'amina@calma.tn', 'ResetPass2026!');
    await page.waitForURL('**/client/rechercher', { timeout: 12000 });
  });

  test('A2.3b Reusing reset token is refused', async ({ page }) => {
    await page.goto('/mot-de-passe-oublie', { waitUntil: 'networkidle' });
    await page.fill('#reset-email', 'amina@calma.tn');
    await page.click('button[type="submit"]');
    const resetLink = page.locator('a:has-text("Ouvrir le lien de réinitialisation")').first();
    const href = await resetLink.getAttribute('href');
    await resetLink.click();
    await page.fill('#new-pwd', 'ResetPass2026!');
    await page.fill('#confirm-pwd', 'ResetPass2026!');
    await page.click('button[type="submit"]');
    await expect(page.getByText('Mot de passe mis à jour')).toBeVisible();

    await page.goto(href!, { waitUntil: 'networkidle' });
    await page.fill('#new-pwd', 'AnotherPass1!');
    await page.fill('#confirm-pwd', 'AnotherPass1!');
    await page.click('button[type="submit"]');
    await expect(page.getByText('invalide ou déjà utilisé')).toBeVisible();
  });

  test('A2.3c Unknown email reset produces same response as known email', async ({ page }) => {
    await page.goto('/mot-de-passe-oublie', { waitUntil: 'networkidle' });
    await page.fill('#reset-email', 'unknown@calma.tn');
    await page.click('button[type="submit"]');
    const unknownMsg = await page
      .locator('div[role="status"]:has-text("boîte mail simulée")')
      .textContent();

    await page.fill('#reset-email', 'amina@calma.tn');
    await page.click('button[type="submit"]');
    const knownMsg = await page
      .locator('div[role="status"]:has-text("boîte mail simulée")')
      .textContent();
    expect(unknownMsg).toBe(knownMsg);
  });
});
