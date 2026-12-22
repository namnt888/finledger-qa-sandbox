import { type Locator, type Page } from '@playwright/test';

/**
 * Page Object Model (3-Layer POM) for FinLedger Authentication & Login Gate (FINQA-101).
 *
 * - Layer 1 (Locators): Centralized `data-testid` selectors from `specs/jira-tickets/FINQA-101-login-auth.md`.
 * - Layer 2 (Actions): Reusable atomic actions and business login/logout flows.
 * - Layer 3 (Assertions): Kept inside `e2e/tests/06-login-auth.spec.ts` so specs read as living BDD docs.
 */
export class LoginPage {
  readonly page: Page;

  // Layer 1 — Login Gate Locators
  readonly loginForm: Locator;
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly rememberCheckbox: Locator;
  readonly submitButton: Locator;
  readonly errorBanner: Locator;
  readonly demoFillButton: Locator;

  // Post-Login Navigation & Session Locators
  readonly navLogoutButton: Locator;
  readonly navUserBadge: Locator;
  readonly cardHeaderTitle: Locator;

  constructor(page: Page) {
    this.page = page;

    this.loginForm = page.getByTestId('login-form');
    this.usernameInput = page.getByTestId('login-username-input');
    this.passwordInput = page.getByTestId('login-password-input');
    this.rememberCheckbox = page.getByTestId('login-remember-checkbox');
    this.submitButton = page.getByTestId('login-submit-btn');
    this.errorBanner = page.getByTestId('login-error-banner');
    this.demoFillButton = page.getByTestId('login-demo-fill-btn');

    this.navLogoutButton = page.getByTestId('nav-logout-btn');
    this.navUserBadge = page.getByTestId('nav-user-badge');
    this.cardHeaderTitle = page.getByTestId('card-header-title');
  }

  // Layer 2 — Atomic Actions & Business Flows

  /** Opens the root URL (`/`) WITHOUT `?mock=1` so the Login Gate is enforced. */
  async gotoRoot(): Promise<void> {
    await this.page.goto('/');
  }

  /** Clears localStorage and sessionStorage to guarantee an unauthenticated browser state. */
  async clearBrowserSession(): Promise<void> {
    await this.page.evaluate(() => {
      window.localStorage.clear();
      window.sessionStorage.clear();
    });
  }

  /** Reads stored authentication keys from `localStorage`. */
  async getStoredSession(): Promise<{ token: string | null; user: string | null }> {
    return this.page.evaluate(() => ({
      token: window.localStorage.getItem('finledger_auth_token'),
      user: window.localStorage.getItem('finledger_auth_user'),
    }));
  }

  /** Fills username and password inputs. */
  async fillCredentials(username: string, password: string): Promise<void> {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
  }

  /** Toggles the "Remember me" checkbox to the desired checked state. */
  async setRememberMe(checked: boolean): Promise<void> {
    if (checked) {
      await this.rememberCheckbox.check();
    } else {
      await this.rememberCheckbox.uncheck();
    }
  }

  /** Clicks the one-click synthetic QA demo credentials fill button. */
  async clickDemoFill(): Promise<void> {
    await this.demoFillButton.click();
  }

  /** Clicks the login submit button. */
  async submit(): Promise<void> {
    await this.submitButton.click();
  }

  /** High-level flow: fills credentials and submits the login form. */
  async loginAs(username: string, password: string, remember = false): Promise<void> {
    await this.fillCredentials(username, password);
    if (remember) {
      await this.setRememberMe(true);
    }
    await this.submit();
  }

  /** High-level flow: clicks the Logout button in navigation. */
  async logout(): Promise<void> {
    await this.navLogoutButton.click();
  }
}
