# Test Plan: Student Account Management System

**Application**: COBOL Student Account Management System  
**Purpose**: Validate all business logic and functionality of the account management system  
**Date Created**: 2026-12-08  
**Version**: 1.0  
**Scope**: Menu navigation, balance operations (View, Credit, Debit), data persistence, and validation logic

---

## Test Execution Summary

| Metric | Value |
|--------|-------|
| Total Test Cases | 47 |
| Test Environment | GnuCOBOL 3.1.2 / Node.js (Post-Migration) |
| Test Date | TBD |
| Test By | QA/Stakeholder |

---

## Node.js Automated Tests

Run `npm test` from `src/accounting`. The tests in
[`index.test.js`](../src/accounting/index.test.js) use Node.js's built-in test
runner, so no additional test framework packages are required. Test names
reference the case IDs below; cases with identical flows may share a test.
Automated results do not replace stakeholder sign-off.

The original COBOL-plan expectations below are retained for review. The Node.js
tests make these distinctions explicit:

- **TC-019 and TC-035:** The plan describes accepting or capping overflowing
  credits, or having no upper limit. The agreed Node.js behavior rejects credits
  that exceed 999999.99 and leaves the balance unchanged. The automated tests
  check that behavior, not the original acceptance expectations; stakeholders
  should review this difference.
- **TC-042:** The plan leaves fractional-cent behavior to be verified. The
  agreed Node.js behavior rejects `100.125` without changing the balance.
- **TC-039 and TC-046:** The tests verify that a new process starts with a fresh
  balance; the application does not display a separate storage acknowledgment.
- **TC-047:** The test checks the permitted error response for `12` and that the
  next line is processed as a new choice.
- Expected balance values in the table are shown without leading zeros. Actual
  COBOL and Node.js displays use six digits before the decimal point, such as
  `001000.00`; the tests check this display format.

---

## Test Cases

### Category 1: Menu Navigation and Exit

| Test Case ID | Test Case Description | Pre-conditions | Test Steps | Expected Result | Actual Result | Status | Comments |
|---|---|---|---|---|---|---|---|
| TC-001 | Display Main Menu on Application Start | Application not running | 1. Launch the application | Main menu is displayed with options 1-4 clearly visible | | | |
| TC-002 | Accept Valid Menu Selection (1) | Main menu is displayed | 1. Enter "1" at menu prompt | Program accepts input and executes View Balance operation | | | |
| TC-003 | Accept Valid Menu Selection (2) | Main menu is displayed | 1. Enter "2" at menu prompt | Program accepts input and executes Credit Account operation | | | |
| TC-004 | Accept Valid Menu Selection (3) | Main menu is displayed | 1. Enter "3" at menu prompt | Program accepts input and executes Debit Account operation | | | |
| TC-005 | Accept Valid Menu Selection (4 - Exit) | Main menu is displayed | 1. Enter "4" at menu prompt | Program terminates with message "Exiting the program. Goodbye!" | | | |
| TC-006 | Reject Invalid Menu Selection | Main menu is displayed | 1. Enter "5" at menu prompt | Program displays error message "Invalid choice, please select 1-4." and redisplays menu | | | |
| TC-007 | Reject Non-Numeric Menu Input | Main menu is displayed | 1. Enter "A" at menu prompt | Program displays error message and redisplays menu | | | |
| TC-008 | Menu Loop Continues After Invalid Entry | Invalid selection was rejected | 1. Enter "5" at menu prompt 2. Observe menu re-appears 3. Enter "1" (valid) | Menu re-displays and accepts valid input on retry | | | |
| TC-009 | Return to Menu After Each Operation | Any operation is completed | 1. Complete an operation (View, Credit, or Debit) | Control returns to main menu for next selection | | | |

---

### Category 2: Initial Balance and Data State

| Test Case ID | Test Case Description | Pre-conditions | Test Steps | Expected Result | Actual Result | Status | Comments |
|---|---|---|---|---|---|---|---|
| TC-010 | Verify Initial Account Balance | Application starts (first execution) | 1. Select option 1 (View Balance) | Display shows balance of 1000.00 | | | |
| TC-011 | Balance Persists Across Operations | Initial balance is 1000.00 | 1. Credit 500.00 2. View balance | Balance shows 1500.00 (initial + credit) | | | |
| TC-012 | Verify Balance Format | Any balance display operation | Display balance with exactly 2 decimal places (e.g., 1000.00, not 1000) | Balance displays in format XXXXX.XX with currency precision | | | |

---

### Category 3: View Balance Operation (TOTAL)

| Test Case ID | Test Case Description | Pre-conditions | Test Steps | Expected Result | Actual Result | Status | Comments |
|---|---|---|---|---|---|---|---|
| TC-013 | View Current Balance - Initial State | Application started, no prior operations | 1. Select option 1 (View Balance) | Display "Current balance: 1000.00" | | | |
| TC-014 | View Current Balance - After Credit | Account has been credited with funds | 1. Credit 250.00 (balance now 1250.00) 2. Select option 1 | Display "Current balance: 1250.00" | | | |
| TC-015 | View Current Balance - After Debit | Account has been debited (amount deducted) | 1. Debit 150.00 (balance now 850.00) 2. Select option 1 | Display "Current balance: 850.00" | | | |
| TC-016 | View Balance is Read-Only Operation | Current balance is 1000.00 | 1. Select option 1 (View Balance) 2. Observe balance 3. Select option 1 again | Balance remains unchanged (1000.00) | | | |

---

### Category 4: Credit Operation (CREDIT - Deposit)

| Test Case ID | Test Case Description | Pre-conditions | Test Steps | Expected Result | Actual Result | Status | Comments |
|---|---|---|---|---|---|---|---|
| TC-017 | Credit Positive Amount | Initial balance 1000.00 | 1. Select option 2 (Credit) 2. Enter amount 500.00 | Display "Amount credited. New balance: 1500.00" | | | |
| TC-018 | Credit Small Amount | Initial balance 1000.00 | 1. Select option 2 (Credit) 2. Enter amount 0.01 | Display "Amount credited. New balance: 1000.01" | | | |
| TC-019 | Credit Large Amount | Initial balance 1000.00 | 1. Select option 2 (Credit) 2. Enter amount 999000.00 | Display "Amount credited. New balance: 1000000.00" (or capped at max) | | | |
| TC-020 | Credit Zero Amount | Initial balance 1000.00 | 1. Select option 2 (Credit) 2. Enter amount 0.00 | Display "Amount credited. New balance: 1000.00" (balance unchanged) | | | |
| TC-021 | Multiple Credits Accumulate | Initial balance 1000.00 | 1. Credit 100.00 (balance 1100.00) 2. Credit 200.00 (balance 1300.00) 3. View balance | Display "Current balance: 1300.00" | | | |
| TC-022 | Credit Increases Balance Correctly | Initial balance 1000.00 | 1. Select option 2 2. Enter 250.50 3. Verify calculation | New balance = 1000.00 + 250.50 = 1250.50 | | | |
| TC-023 | Credit Maintains Decimal Precision | Initial balance 1000.50 | 1. Credit 0.25 | New balance = 1000.75 (maintains 2 decimal places) | | | |

---

### Category 5: Debit Operation (DEBIT - Withdrawal)

| Test Case ID | Test Case Description | Pre-conditions | Test Steps | Expected Result | Actual Result | Status | Comments |
|---|---|---|---|---|---|---|---|
| TC-024 | Debit Valid Amount (Sufficient Funds) | Balance is 1000.00 | 1. Select option 3 (Debit) 2. Enter amount 300.00 | Display "Amount debited. New balance: 700.00" | | | |
| TC-025 | Debit Exact Balance | Balance is 1000.00 | 1. Select option 3 (Debit) 2. Enter amount 1000.00 | Display "Amount debited. New balance: 0.00" | | | |
| TC-026 | Debit More Than Available (Insufficient Funds) | Balance is 1000.00 | 1. Select option 3 (Debit) 2. Enter amount 1500.00 | Display "Insufficient funds for this debit." and balance remains 1000.00 | | | |
| TC-027 | Debit Small Amount | Balance is 1000.00 | 1. Select option 3 (Debit) 2. Enter amount 0.01 | Display "Amount debited. New balance: 999.99" | | | |
| TC-028 | Debit with Zero Balance | Balance is 0.00 | 1. Select option 3 (Debit) 2. Enter any amount > 0 | Display "Insufficient funds for this debit." and balance remains 0.00 | | | |
| TC-029 | Multiple Debits Accumulate | Initial balance 1000.00 | 1. Debit 100.00 (balance 900.00) 2. Debit 200.00 (balance 700.00) 3. View balance | Display "Current balance: 700.00" | | | |
| TC-030 | Debit Calculation Accuracy | Balance is 1000.00 | 1. Debit 275.50 2. Verify calculation | New balance = 1000.00 - 275.50 = 724.50 | | | |
| TC-031 | Debit Maintains Decimal Precision | Balance is 1000.50 | 1. Debit 0.25 | New balance = 1000.25 (maintains 2 decimal places) | | | |

---

### Category 6: Validation and Business Rules

| Test Case ID | Test Case Description | Pre-conditions | Test Steps | Expected Result | Actual Result | Status | Comments |
|---|---|---|---|---|---|---|---|
| TC-032 | Insufficient Funds Prevents Debit | Balance is 500.00 | 1. Attempt to debit 600.00 | Debit is rejected, balance remains 500.00 | | | |
| TC-033 | Balance Cannot Go Negative | Any valid balance | 1. Attempt to debit more than balance | System prevents operation, displays error | | | |
| TC-034 | Validation Occurs Before Balance Update | Balance is 1000.00 | 1. Attempt debit 2000.00 2. Check balance not changed | Balance remains 1000.00 (validation happens before debit) | | | |
| TC-035 | Credit Operation Has No Upper Limit Restriction | Balance at max | 1. Credit large amount | Credit is accepted (no artificial cap in business logic) | | | |

---

### Category 7: Data Persistence and State Management

| Test Case ID | Test Case Description | Pre-conditions | Test Steps | Expected Result | Actual Result | Status | Comments |
|---|---|---|---|---|---|---|---|
| TC-036 | Balance Persists Between Operations | Balance is 1500.00 after credit | 1. View balance 2. Credit 100.00 3. View balance | Both views show correct updated balance | | | |
| TC-037 | Sequential Operations Maintain State | Initial balance 1000.00 | 1. Credit 500.00 (1500.00) 2. Debit 200.00 (1300.00) 3. View balance | Final display shows 1300.00 | | | |
| TC-038 | Balance State After Failed Debit | Balance is 1000.00, attempt debit 2000.00 fails | 1. Attempt invalid debit 2. View balance | Balance still shows 1000.00 (unchanged by failed operation) | | | |
| TC-039 | In-Memory Storage Limitation | Program running with current balance | Program acknowledges in-memory storage (data lost on exit) | Note: Current implementation uses in-memory storage only | | | Acceptable for MVP; persistent storage needed for production |

---

### Category 8: Amount Input Handling

| Test Case ID | Test Case Description | Pre-conditions | Test Steps | Expected Result | Actual Result | Status | Comments |
|---|---|---|---|---|---|---|---|
| TC-040 | Accept Decimal Amount | Credit or Debit operation prompted | 1. Enter amount "250.50" | Amount is parsed and processed correctly as 250.50 | | | |
| TC-041 | Accept Whole Number Amount | Credit or Debit operation prompted | 1. Enter amount "500" | Amount is parsed as 500.00 | | | |
| TC-042 | Precision to Cents (2 Decimal Places) | Credit or Debit with fractional cents | 1. Enter amount "100.125" | Amount processed correctly (behavior with 3+ decimals to be verified) | | | |

---

### Category 9: Edge Cases and Error Conditions

| Test Case ID | Test Case Description | Pre-conditions | Test Steps | Expected Result | Actual Result | Status | Comments |
|---|---|---|---|---|---|---|---|
| TC-043 | Debit After Series of Credits and Debits | Balance has changed multiple times | 1. Perform sequence: Credit 500, Debit 100, Credit 300, Debit 200 2. Final debit 50 | All operations execute correctly; final balance is calculated accurately | | | |
| TC-044 | Maximum Balance Test | Determine max representable balance | 1. Repeatedly credit until max approached | System handles maximum value without overflow (PIC 9(6)V99 max: 999999.99) | | | |
| TC-045 | Minimum Balance Test | Balance reduced to 0.00 | 1. Debit to exactly 0.00 2. Attempt debit any amount | Debit to zero succeeds; subsequent debits rejected (insufficient funds) | | | |
| TC-046 | Program Exit Preserves No Data | Multiple operations performed | 1. Run application, perform operations 2. Exit (option 4) 3. Restart application | New session starts with fresh balance of 1000.00 (data not persisted) | | | Note: Expected behavior with current in-memory storage |
| TC-047 | Menu Accepts Only Single Digit | Menu selection expected | 1. Enter "12" at menu 2. Try multiline input | First digit processed or error shown; behavior clarified | | | Implementation-specific |

---

## Test Execution Notes

### Pre-Test Setup
- Ensure GnuCOBOL compiler is installed (or Node.js environment for migrated version)
- Compile application: `cobc -x -o main main.cob data.cob operations.cob`
- Document any environment-specific behaviors

### Test Execution Guidelines
1. Execute tests in sequence within each category
2. Record actual results as tests are run
3. Note any deviations from expected results
4. Document environment details (OS, compiler version, runtime details)
5. Mark test status as **Pass** or **Fail**
6. Use Comments field for observations, screenshots, or logs

### Pass/Fail Criteria
- **PASS**: Actual result matches Expected Result
- **FAIL**: Actual result differs from Expected Result
- **BLOCKED**: Test could not be executed (pre-condition not met)
- **SKIP**: Test not applicable to current environment

---

## Business Logic Summary

### Core Business Rules Tested
1. ✅ Account initialization with 1000.00 balance
2. ✅ Credit (deposit) increases balance
3. ✅ Debit (withdrawal) decreases balance
4. ✅ Insufficient funds validation prevents negative balance
5. ✅ Balance persists across multiple operations
6. ✅ Menu-driven interface with valid option validation
7. ✅ Currency precision (2 decimal places)
8. ✅ Program termination on exit selection

### Known Limitations (Current Implementation)
- **In-Memory Storage**: Data is lost when application exits (no file or database persistence)
- **No User Authentication**: All operations assume single account access
- **Limited Input Validation**: May not validate non-numeric input gracefully in all cases
- **No Audit Trail**: Transaction history is not logged
- **Single Account**: Only one account balance maintained (no account IDs)

---

## Post-Migration to Node.js

When migrating this test plan to the Node.js application:

1. **Replace Menu System**: JavaScript user input handling (CLI or web UI)
2. **Replace COBOL Data Storage**: Node.js variables or database (MongoDB, PostgreSQL, etc.)
3. **Adapt Test Framework**: Use Jest, Mocha, or similar testing frameworks
4. **Add HTTP Tests**: If migrating to API, test via HTTP endpoints
5. **Maintain Test Cases**: Logic remains the same; only implementation changes

### Suggested Node.js Test Framework
```javascript
// Example test using Jest
describe('Account Management System', () => {
  describe('View Balance', () => {
    test('TC-013: Initial balance should be 1000.00', () => {
      expect(viewBalance()).toBe(1000.00);
    });
  });
  
  describe('Credit Operation', () => {
    test('TC-017: Credit 500.00 to 1000.00 balance', () => {
      credit(500.00);
      expect(viewBalance()).toBe(1500.00);
    });
  });
  
  describe('Debit Operation', () => {
    test('TC-024: Debit 300.00 from 1000.00 balance', () => {
      debit(300.00);
      expect(viewBalance()).toBe(700.00);
    });
    
    test('TC-026: Reject debit exceeding balance', () => {
      expect(() => debit(1500.00)).toThrow('Insufficient funds');
    });
  });
});
```

---

## Approval and Sign-Off

| Role | Name | Date | Signature |
|------|------|------|-----------|
| Test Plan Author | AI Assistant | 2026-12-08 | - |
| QA Lead | _____________________ | _____________ | _____________ |
| Business Stakeholder | _____________________ | _____________ | _____________ |
| Project Manager | _____________________ | _____________ | _____________ |

---

## Revision History

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | 2026-12-08 | AI Assistant | Initial test plan created from COBOL application analysis |
| | | | 47 test cases covering all business logic |
| | | | Includes menu navigation, operations, validation, and edge cases |

---

**End of Test Plan Document**
