@FINQA-101 @auth @desktop
Feature: Authentication & Login Gate for FinLedger Banking Portal
  As a FinLedger Banking Portal user
  I want unauthenticated traffic to be gated behind a secure login screen
  So that card balances and transaction ledgers are protected against unauthorized access

  Background:
    Given the browser session is cleared with no stored authentication token

  @FINQA-101 @AC-101-01
  Scenario: Unauthenticated user visiting root is blocked by the Login Gate
    When I visit "/" without the "?mock=1" bypass query parameter
    Then the login form ("login-form") should be visible
    And the card dashboard header ("card-header-title") should not be visible

  @FINQA-101 @AC-101-02
  Scenario: Submitting empty username or password shows inline validation error
    Given I am on the FinLedger Login Gate
    When I submit the login form with empty username and password fields
    Then the inline error banner ("login-error-banner") should be visible
    And I should remain on the Login Gate

  @FINQA-101 @AC-101-03
  Scenario: Submitting invalid credentials displays authentication error
    Given I am on the FinLedger Login Gate
    When I submit username "qa_banking" with an incorrect password "WrongPassword@999"
    Then the error banner should display "Sai tên đăng nhập hoặc mật khẩu"
    And I should remain on the Login Gate

  @FINQA-101 @AC-101-04
  Scenario: Locked user account is blocked with security alert
    Given I am on the FinLedger Login Gate
    When I submit locked account credentials "locked_user" / "FinLedger@2026"
    Then the error banner should display "Tài khoản đang bị tạm khóa"
    And I should remain on the Login Gate

  @FINQA-101 @AC-101-05
  Scenario: Valid login authenticates, persists session, and opens Card Dashboard
    Given I am on the FinLedger Login Gate
    When I log in with valid synthetic credentials "qa_banking" / "FinLedger@2026"
    Then the FinLedger Card Dashboard ("card-header-title") should be visible
    And the navigation user badge ("nav-user-badge") should display "qa_banking"
    And the authentication session should be persisted in localStorage

  @FINQA-101 @AC-101-06
  Scenario: Logging out clears browser session and returns immediately to Login Gate
    Given I am logged into FinLedger as "qa_banking"
    When I click the Logout button ("nav-logout-btn")
    Then the browser session token in localStorage should be cleared
    And the Login Gate ("login-form") should be displayed immediately
