@FINQA-102 @transfers @desktop
Feature: 2-Leg Atomic Fund Transfer & Idempotency Guard
  As an authenticated FinLedger banking user
  I want to execute 2-leg internal transfers with strict balance and idempotency checks
  So that money is never lost, overdrawn, or double-spent

  Background:
    Given I open FinLedger in deterministic mock mode ("/?mock=1")

  @FINQA-102 @AC-102-01
  Scenario: Navigate to Transfers page and verify all transfer form controls
    When I click the Transfers navigation link ("nav-transfers")
    Then the transfer form ("transfer-form") should be visible
    And the source account selector, target account selector, amount input, note input, idempotency key input, and submit button should all be visible

  @FINQA-102 @AC-102-02
  Scenario: Submit a valid 2-leg fund transfer between VPBank Main and VIB Max
    Given I am on the FinLedger Transfers page
    When I submit a transfer of 500000 VND from "VPBank Main" to "VIB Max" with a unique idempotency key
    Then the transfer result banner ("transfer-result-banner") should confirm success with a transaction UUID
    And the transfer history list ("transfer-history-list") should record the completed transfer

  @FINQA-102 @AC-102-03
  Scenario: Reject transfer when amount exceeds available source balance (422 Boundary)
    Given I am on the FinLedger Transfers page
    When I submit a transfer of 999999999999 VND from "VPBank Main" to "VIB Max"
    Then the transfer result banner should show the insufficient balance error "Số dư khả dụng không đủ"

  @FINQA-102 @AC-102-04
  Scenario: Reject invalid amount (<= 0) and same source/target account (400 Validation)
    Given I am on the FinLedger Transfers page
    When I submit a transfer with amount 0 VND from "VPBank Main" to "VIB Max"
    Then the transfer result banner should display a validation error
    When I submit a transfer of 100000 VND from "VPBank Main" to the same account "VPBank Main"
    Then the transfer result banner should display a same-account validation error

  @FINQA-102 @AC-102-05
  Scenario: Block duplicate transfer with the same idempotency_key (409 Double-Spend Guard)
    Given I am on the FinLedger Transfers page
    When I submit a valid transfer of 250000 VND with idempotency key "idem-finqa-102-dup-check"
    Then the first transfer should succeed
    When I submit a second transfer using the exact same idempotency key "idem-finqa-102-dup-check"
    Then the transfer result banner should reject the duplicate request with a 409 Conflict error
