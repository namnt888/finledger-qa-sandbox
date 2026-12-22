import { expect, test } from '@playwright/test';
import { CardDetailPage } from '../pages/CardDetailPage';

/**
 * Deterministic custom Finance Bridge payload used to demonstrate Playwright's
 * `page.route()` network interception — zero dependency on Live DB or external APIs.
 */
const CUSTOM_MOCK_BRIDGE_PAYLOAD = {
  source: 'playwright-route-mock',
  cycle: '2026-12',
  account: {
    name: 'VIB Max',
    available_balance: 250_000_000,
    utilized_debt: 150_000_000,
    credit_limit: 400_000_000,
    cashback_earned: 1_200_000,
    cashback_cap: 2_000_000,
  },
  transactions: [
    {
      id: '11111111-2222-4333-8444-555555555555',
      merchant: 'Shopee Mall — Mocked Order',
      amount: 4_500_000,
      cashback_share: 360_000,
      final_price: 4_140_000,
      status: 'posted',
    },
  ],
};

test.describe('Feature: Network Interception & API Mocking Demo (page.route)', () => {
  test('Scenario 5a: Intercept Finance Bridge API calls with a custom mocked JSON payload', async ({ page }) => {
    const cardPage = new CardDetailPage(page);
    const leakedLiveRequests: string[] = [];
    let interceptedCallCount = 0;

    await test.step('Given Playwright intercepts Bridge API routes and monitors external traffic', async () => {
      // Guardrail: fail if the browser attempts an unmocked call to production Cloudflare Workers
      page.on('request', (req) => {
        const url = req.url();
        if (url.includes('workers.dev') && !url.includes('mock-bridge')) {
          leakedLiveRequests.push(url);
        }
      });

      // Intercept any Finance Bridge snapshot endpoint with our deterministic JSON fixture
      await page.route('**/api/mock-bridge/snapshot**', async (route) => {
        interceptedCallCount += 1;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          headers: { 'x-mocked-by': 'playwright-e2e' },
          body: JSON.stringify(CUSTOM_MOCK_BRIDGE_PAYLOAD),
        });
      });
    });

    await test.step('When the FinLedger app loads in isolated mode and requests the Bridge snapshot endpoint', async () => {
      await cardPage.gotoMock();

      const responseData = await page.evaluate(async () => {
        const res = await fetch('/api/mock-bridge/snapshot?account=VIB+Max&cycle=2026-12');
        return {
          status: res.status,
          mockedBy: res.headers.get('x-mocked-by'),
          body: await res.json(),
        };
      });

      expect(responseData.status).toBe(200);
      expect(responseData.mockedBy).toBe('playwright-e2e');
      expect(responseData.body.source).toBe('playwright-route-mock');
      expect(responseData.body.account.available_balance).toBe(250_000_000);
      expect(responseData.body.transactions).toHaveLength(1);
    });

    await test.step('Then the route handler should have served the mocked payload with zero live DB calls', async () => {
      expect(interceptedCallCount).toBe(1);
      expect(leakedLiveRequests).toEqual([]);
      await expect(cardPage.cardHeaderTitle).toContainText(/VIB Max/i);
      await expect(cardPage.kpiAvailable).toBeVisible();
    });
  });

  test('Scenario 5b: Graceful UI resilience when Bridge API returns HTTP 503', async ({ page }) => {
    const cardPage = new CardDetailPage(page);

    await test.step('Given Playwright simulates a 503 Service Unavailable response on Bridge API endpoints', async () => {
      await page.route('**/mcp/**', async (route) => {
        await route.fulfill({
          status: 503,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'BRIDGE_TEMPORARILY_UNAVAILABLE' }),
        });
      });
    });

    await test.step('When I open FinLedger in deterministic mock fallback mode', async () => {
      await cardPage.gotoMock();
    });

    await test.step('Then the UI should remain functional with KPIs and transactions rendered', async () => {
      await expect(cardPage.cardHeaderTitle).toContainText(/VIB Max/i);
      await expect(cardPage.kpiAvailable).toBeVisible();
      await expect(cardPage.getVisibleTransactionRows().first()).toBeVisible();
    });
  });
});
