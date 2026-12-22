Feature: VIB Max Credit Card Ledger & Cashback Management (FinLedger Web App)
  As a personal finance owner managing credit cards and cashback caps
  I want to inspect KPIs, filter transactions, review receipt timelines, and verify cashback rules
  So that I can reconcile statements accurately on both Desktop and Mobile without mental arithmetic

  Background:
    Given the FinLedger Web App is opened in deterministic mock mode ("/?mock=1")

  @desktop @smoke
  Scenario: 1. Display VIB Max summary header, 4 formatted KPIs, and toggle linked family cards
    Given I am viewing the VIB Max card detail page on a Desktop viewport (1440x900)
    Then the card header title should display "VIB Max"
    And all 4 KPI cards (Available, Debt, Cashback, Lent) should be visible with formatted currency values
    When I click the linked family cards toggle button
    Then the linked family cards list visibility should toggle cleanly
    When I click the linked family cards toggle button again
    Then the linked family cards list should return to its previous visibility state

  @desktop @transactions
  Scenario: 2. Filter transactions by tabs & search and inspect Master-Detail Right Receipt Panel
    Given I am viewing the VIB Max transaction ledger on Desktop
    When I switch to the "Quẹt hộ" (lent) tab
    Then only matching lent transactions should be listed
    When I switch to the "Chờ hoàn" (refund) tab
    Then only matching refund transactions should be listed
    When I return to the "All" tab and search for a non-existent keyword
    Then the empty transaction state should be displayed
    When I clear the search and select a transaction row
    Then the right receipt panel should show the transaction UUID, timeline steps, final price, and copy UUID button

  @desktop @cashback
  Scenario: 3. Review Cashback & Rules tab (Cap Progress, 4-tier Elite Table, MCC List)
    Given I am viewing the VIB Max card detail page on Desktop
    When I switch to the "Cashback & Quy tắc" tab
    Then the cashback cap progress indicator should be visible
    And the 4-tier Elite cashback comparison table should be visible
    And the eligible MCC category code list should be visible

  @mobile @responsive
  Scenario: 4. Open Receipt Bottom Sheet on Mobile viewport (390x844)
    Given I am viewing the VIB Max card detail page on a Mobile viewport (390x844)
    Then the stacked mobile transaction cards should be visible
    And the desktop right receipt panel should remain hidden
    When I tap the first transaction card
    Then the slide-up receipt bottom sheet should appear with UUID, timeline, and final price

  @desktop @api-mocking
  Scenario: 5. Intercept Finance Bridge API calls with Playwright page.route()
    Given Playwright intercepts Finance Bridge API endpoints with a custom mocked payload
    When the app loads in isolated test mode and a Bridge snapshot request is issued
    Then the intercepted endpoint should return the custom mocked payload with HTTP 200
    And no unmocked live production API calls should be made
    And the FinLedger UI should remain resilient even when a backend endpoint returns HTTP 503
