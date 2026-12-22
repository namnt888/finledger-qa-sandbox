import { expect, test } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';

const VALID_USER = 'qa_banking';
const VALID_PASS = 'FinLedger@2026';
const LOCKED_USER = 'locked_user';

test.describe('Feature: Authentication & Login Gate (FINQA-101)', () => {
  test.beforeEach(async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.gotoRoot();
    await loginPage.clearBrowserSession();
    await loginPage.gotoRoot();
  });

  test('[@FINQA-101 @AC-101-01] Unauthenticated user visiting "/" sees Login Gate and cannot view card dashboard', async ({
    page,
  }) => {
    const loginPage = new LoginPage(page);

    await test.step('Given an unauthenticated user visits "/" without "?mock=1"', async () => {
      await expect(loginPage.loginForm).toBeVisible();
    });

    await test.step('Then the login inputs and submit controls should be visible while card dashboard stays hidden', async () => {
      await expect(loginPage.usernameInput).toBeVisible();
      await expect(loginPage.passwordInput).toBeVisible();
      await expect(loginPage.submitButton).toBeVisible();
      await expect(loginPage.cardHeaderTitle).toBeHidden();
    });
  });

  test('[@FINQA-101 @AC-101-02] Submitting empty username or password blocks login and shows inline error banner', async ({
    page,
  }) => {
    const loginPage = new LoginPage(page);

    await test.step('When I submit the login form with empty username and password', async () => {
      await loginPage.fillCredentials('', '');
      await loginPage.submit();
    });

    await test.step('Then an inline validation error banner should appear and keep the user on Login Gate', async () => {
      await expect(loginPage.errorBanner).toBeVisible();
      await expect(loginPage.errorBanner).toContainText(/nhập đầy đủ|bắt buộc|required/i);
      await expect(loginPage.loginForm).toBeVisible();
      await expect(loginPage.cardHeaderTitle).toBeHidden();
    });
  });

  test('[@FINQA-101 @AC-101-03] Submitting invalid credentials displays authentication error and keeps user on Login Gate', async ({
    page,
  }) => {
    const loginPage = new LoginPage(page);

    await test.step('When I submit wrong credentials', async () => {
      await loginPage.loginAs(VALID_USER, 'WrongPassword@999');
    });

    await test.step('Then the error banner should display "Sai tên đăng nhập hoặc mật khẩu"', async () => {
      await expect(loginPage.errorBanner).toBeVisible();
      await expect(loginPage.errorBanner).toContainText(/Sai tên đăng nhập hoặc mật khẩu/i);
      await expect(loginPage.loginForm).toBeVisible();
      await expect(loginPage.cardHeaderTitle).toBeHidden();
    });
  });

  test('[@FINQA-101 @AC-101-04] Submitting locked_user displays locked-account security alert and blocks login', async ({
    page,
  }) => {
    const loginPage = new LoginPage(page);

    await test.step('When I submit the locked account credentials (locked_user)', async () => {
      await loginPage.loginAs(LOCKED_USER, VALID_PASS);
    });

    await test.step('Then the security alert "Tài khoản đang bị tạm khóa" should be shown and access blocked', async () => {
      await expect(loginPage.errorBanner).toBeVisible();
      await expect(loginPage.errorBanner).toContainText(/Tài khoản đang bị tạm khóa/i);
      await expect(loginPage.loginForm).toBeVisible();
      await expect(loginPage.cardHeaderTitle).toBeHidden();
    });
  });

  test('[@FINQA-101 @AC-101-05] Valid login authenticates, persists session in localStorage, and opens Card Dashboard', async ({
    page,
  }) => {
    const loginPage = new LoginPage(page);

    await test.step('When I log in with valid synthetic QA credentials (qa_banking / FinLedger@2026)', async () => {
      await loginPage.loginAs(VALID_USER, VALID_PASS, true);
    });

    await test.step('Then the FinLedger Card Dashboard should load with user badge visible', async () => {
      await expect(loginPage.cardHeaderTitle).toBeVisible();
      await expect(loginPage.navUserBadge).toBeVisible();
      await expect(loginPage.navUserBadge).toContainText(/qa_banking/i);
    });

    await test.step('And the authentication session should be persisted in localStorage', async () => {
      const session = await loginPage.getStoredSession();
      expect(session.token).toBeTruthy();
      expect(session.user).toBeTruthy();
    });
  });

  test('[@FINQA-101 @AC-101-06] Clicking Logout clears session storage and returns immediately to Login Gate', async ({
    page,
  }) => {
    const loginPage = new LoginPage(page);

    await test.step('Given I am authenticated as qa_banking on the Card Dashboard', async () => {
      await loginPage.loginAs(VALID_USER, VALID_PASS);
      await expect(loginPage.cardHeaderTitle).toBeVisible();
    });

    await test.step('When I click the Logout button (nav-logout-btn)', async () => {
      await expect(loginPage.navLogoutButton).toBeVisible();
      await loginPage.logout();
    });

    await test.step('Then localStorage session should be cleared and the Login Gate should reappear', async () => {
      await expect(loginPage.loginForm).toBeVisible();
      await expect(loginPage.cardHeaderTitle).toBeHidden();

      const session = await loginPage.getStoredSession();
      expect(session.token).toBeNull();
      expect(session.user).toBeNull();
    });
  });
});
