# COBOL Student Account Management System - Documentation

## Overview

This documentation provides a detailed reference for the COBOL-based Student Account Management System. The system manages student account operations including balance queries, credit transactions, and debit transactions.

## Node.js Accounting Application

The migrated application combines the three COBOL modules in
[`src/accounting/index.js`](../src/accounting/index.js). It follows the sequence
diagrams below: display the menu, accept an operation and amount, read the current
balance, validate and calculate the transaction, then update the balance and
display the result. Amount prompts and balance messages come from the transaction
logic (the legacy Operations module), not the main menu.

### Setup and Run

Prerequisites: Node.js 22 or later and npm. No third-party runtime or test
dependencies are needed.

From the repository root:

```bash
cd src/accounting
npm install
npm start
```

For debugging, select **Run Accounting App** in VS Code's **Run and Debug**
sidebar. The launch configuration uses the integrated terminal for menu input.
Run the focused unit and CLI integration tests with `npm test` from
`src/accounting`.

### Preserved Rules and Agreed Safety Changes

- The four menu options and normal transaction messages remain unchanged.
- One in-memory account starts at 1000.00; its balance resets on restart.
- Credits add funds; debits require sufficient funds, including allowing a debit
  equal to the balance. Failed transactions leave the balance unchanged.
- Zero credits and debits are allowed. Balance queries are read-only.
- Integer cents preserve exact arithmetic. Displays retain COBOL's six-digit
  whole-number field and two decimal places (for example, `001000.00`).
  A GnuCOBOL comparison exposed a legacy boundary discrepancy: crediting
  `998999.99` to `1000.00` displayed `999999.90`. Node.js preserves the exact
  result `999999.99` rather than reproducing that discrepancy.
- As agreed for data integrity, invalid/negative amounts, sub-cent precision, and
  amounts above 999999.99 are rejected with explicit messages. A credit that
  would exceed that balance is also rejected rather than overflowing the legacy
  field. These guards intentionally improve on COBOL's unvalidated input.
- Closing input exits cleanly; no incomplete transaction is applied.

The exported `Account` class accepts amount strings for `credit` and `debit`.
`getBalance()` and successful transactions return integer cents. Rejected
transactions throw an error without changing the balance.

## Project Structure

```
src/cobol/
├── main.cob          # Main program entry point and menu system
├── data.cob          # Data persistence layer for account balance
└── operations.cob    # Business logic for account operations
```

---

## COBOL File Documentation

### 1. **main.cob** - Main Program (Program-ID: MainProgram)

**Purpose:**
The entry point of the Account Management System. This module provides an interactive menu-driven interface for users to manage student accounts.

**Key Functions:**
- Display main menu with operation choices
- Accept user input for menu selection
- Route user requests to appropriate operations
- Control program flow until user exits

**Key Components:**

| Component | Type | Description |
|-----------|------|-------------|
| USER-CHOICE | PIC 9 | Stores the user's menu selection (1-4) |
| CONTINUE-FLAG | PIC X(3) | Loop control flag ('YES' or 'NO') |

**Menu Options:**
1. **View Balance** - Displays the current account balance
2. **Credit Account** - Adds funds to the account
3. **Debit Account** - Withdraws funds from the account
4. **Exit** - Terminates the program

**Business Rules:**
- Menu loop continues until user selects option 4 (Exit)
- Invalid menu selections display an error message and re-prompt
- All account operations are delegated to the Operations module

**Flow:**
1. Display formatted menu banner
2. Accept user choice (1-4)
3. Evaluate choice and call corresponding operation
4. Repeat until user selects Exit
5. Display goodbye message and terminate

---

### 2. **data.cob** - Data Module (Program-ID: DataProgram)

**Purpose:**
Manages persistent storage and retrieval of student account balance data. This module serves as the data access layer for the system.

**Key Functions:**
- Read current account balance from storage
- Write updated balance to storage
- Maintain account data consistency

**Key Components:**

| Component | Type | Description |
|-----------|------|-------------|
| STORAGE-BALANCE | PIC 9(6)V99 | In-memory storage for account balance (initialized to 1000.00) |
| OPERATION-TYPE | PIC X(6) | Specifies the operation: 'READ' or 'WRITE' |
| PASSED-OPERATION | PIC X(6) | Linkage parameter: operation type from caller |
| BALANCE | PIC 9(6)V99 | Linkage parameter: balance value to read/write |

**Supported Operations:**

| Operation | Description |
|-----------|-------------|
| READ | Retrieve the current balance from STORAGE-BALANCE |
| WRITE | Update the STORAGE-BALANCE with a new value |

**Business Rules:**
- Initial account balance is set to 1000.00
- Balance is stored with two decimal places (currency format)
- Maximum balance value: 999,999.99
- Balance is maintained in a simple in-memory variable (non-persistent storage)
- All balance modifications must go through the WRITE operation

**Data Format:**
- **STORAGE-BALANCE**: 9(6)V99 format
  - 6 digits before decimal point
  - 2 digits after decimal point (cents)
  - Valid range: 0.00 to 999,999.99

---

### 3. **operations.cob** - Operations Module (Program-ID: Operations)

**Purpose:**
Implements the core business logic for account operations. This module orchestrates transaction processing between the user interface and the data layer.

**Key Functions:**
- Retrieve and display current account balance
- Process credit (deposit) transactions
- Process debit (withdrawal) transactions
- Validate transaction amounts
- Enforce business rules for account operations

**Key Components:**

| Component | Type | Description |
|-----------|------|-------------|
| OPERATION-TYPE | PIC X(6) | Specifies the type of operation to perform |
| AMOUNT | PIC 9(6)V99 | Transaction amount entered by user |
| FINAL-BALANCE | PIC 9(6)V99 | Current account balance (initialized to 1000.00) |
| PASSED-OPERATION | PIC X(6) | Linkage parameter: operation type from caller |

**Supported Operations:**

#### **TOTAL** - View Account Balance
- **Action**: Retrieves and displays the current account balance
- **Process**:
  1. Call DataProgram with 'READ' operation
  2. Display formatted balance message
- **Output**: "Current balance: [amount]"

#### **CREDIT** - Credit/Deposit Funds
- **Action**: Adds funds to the student account
- **Process**:
  1. Prompt user to enter credit amount
  2. Read current balance via DataProgram
  3. Add entered amount to balance
  4. Write updated balance back to DataProgram
  5. Display confirmation with new balance
- **Output**: "Amount credited. New balance: [amount]"
- **Validation**: None (accepts any positive input)

#### **DEBIT** - Debit/Withdraw Funds
- **Action**: Removes funds from the student account
- **Process**:
  1. Prompt user to enter debit amount
  2. Read current balance via DataProgram
  3. Verify balance is sufficient
  4. If sufficient: subtract amount and update balance
  5. If insufficient: display error message
- **Output**: 
  - Success: "Amount debited. New balance: [amount]"
  - Failure: "Insufficient funds for this debit."

**Business Rules:**

| Rule | Description |
|------|-------------|
| **Insufficient Funds Check** | Debit transactions are rejected if requested amount exceeds current balance |
| **Balance Precision** | All amounts maintain two decimal places (cents) |
| **Transaction Atomicity** | Each operation either completes fully or is rejected (no partial debits) |
| **Initial Balance** | Accounts start with a default balance of 1000.00 |
| **Credit Limit** | Maximum balance cannot exceed 999,999.99 |

**Error Handling:**
- Debit operations validate available funds before processing
- Insufficient balance transactions are rejected with descriptive message
- No automatic overdraft protection

---

## System Architecture

### Component Interaction Flow

```
┌──────────────────┐
│   main.cob       │
│  (MainProgram)   │
└────────┬─────────┘
         │
         ├─────────── CALL Operations (operation type)
         │
         └─────────── Loop & Menu Management


┌──────────────────┐          ┌──────────────────┐
│ operations.cob   │  CALL    │   data.cob       │
│  (Operations)    │─────────▶│  (DataProgram)   │
└──────────────────┘          └──────────────────┘
     │                              │
     └──────────────────────────────┘
     (READ/WRITE balance data)
```

### Data Flow for Each Operation

**View Balance (TOTAL):**
```
User Menu → main.cob → operations.cob → data.cob (READ) → Display Balance
```

**Credit Account (CREDIT):**
```
User Menu → main.cob → operations.cob → 
  Accept Amount → data.cob (READ) → 
  Add Amount → data.cob (WRITE) → 
  Display New Balance
```

**Debit Account (DEBIT):**
```
User Menu → main.cob → operations.cob → 
  Accept Amount → data.cob (READ) → 
  Validate Balance → 
  (If Valid) Subtract Amount → data.cob (WRITE) → Display New Balance
  (If Invalid) Display Error
```

---

## Running the Application

### Prerequisites
- COBOL compiler (e.g., GnuCOBOL, IBM Enterprise COBOL)
- Runtime environment compatible with COBOL

### Execution
```bash
cobolc -x main.cob data.cob operations.cob
./main
```

### Typical Session Example
```
--------------------------------
Account Management System
1. View Balance
2. Credit Account
3. Debit Account
4. Exit
--------------------------------
Enter your choice (1-4): 1
Current balance: 1000.00
--------------------------------
Enter your choice (1-4): 2
Enter credit amount: 500.00
Amount credited. New balance: 1500.00
--------------------------------
Enter your choice (1-4): 3
Enter debit amount: 200.00
Amount debited. New balance: 1300.00
--------------------------------
Enter your choice (1-4): 4
Exiting the program. Goodbye!
```

---

## Student Account Business Rules Summary

### Account Initialization
- Each student account begins with a default balance of **1000.00**
- Accounts are created with no overdraft privileges

### Balance Management
- Balances are stored with currency precision (two decimal places)
- Maximum representable balance: 999,999.99
- Minimum balance: 0.00

### Transaction Rules

| Transaction Type | Rules |
|-----------------|-------|
| **Credit (Deposit)** | No limits; amount is accepted as entered and added to balance |
| **Debit (Withdrawal)** | Rejected if insufficient funds; prevents negative balances |
| **Balance Query** | Read-only operation; returns current balance without modification |

### Data Persistence
- Current implementation uses in-memory storage
- Balance is maintained during program execution
- **Note**: Changes are lost when the program terminates
- **Future Enhancement**: Consider implementing file-based or database persistence for production use

### Input Validation
- Menu selections (1-4) are validated; invalid entries trigger re-prompt
- Transaction amounts are accepted as floating-point values
- Debit operations validate available funds before processing

---

## Future Enhancement Considerations

1. **Persistent Storage**: Implement file I/O or database integration to retain account data beyond program execution
2. **Multiple Accounts**: Extend system to support multiple student accounts with account IDs
3. **Transaction History**: Log all transactions for audit trail and account reconciliation
4. **Interest Accrual**: Add functionality to calculate and apply interest on account balances
5. **Scheduled Withdrawals**: Support recurring debit transactions (e.g., monthly fees)
6. **Overdraft Protection**: Implement optional overdraft features with associated fees
7. **Account Status**: Add account states (active, suspended, closed) with appropriate restrictions
8. **Security**: Add authentication and authorization for account access
9. **Reporting**: Generate balance statements and transaction reports

---

## Glossary

| Term | Definition |
|------|-----------|
| **Balance** | The current amount of funds in a student account |
| **Credit** | A deposit transaction that increases account balance |
| **Debit** | A withdrawal transaction that decreases account balance |
| **Linkage Section** | COBOL mechanism for passing parameters between programs |
| **Working-Storage** | COBOL section for local variables within a program |
| **CALL** | COBOL statement to invoke another program module |
| **GOBACK** | COBOL statement to return control to the calling program |
| **PIC (Picture)** | COBOL data type specification |

---

## Technical Notes

- **Data Type**: Numeric edited picture clause `PIC 9(6)V99` represents amounts up to 999,999.99
- **Program Modularization**: Clear separation of concerns between UI (main), business logic (operations), and data access (data)
- **Error Recovery**: Invalid menu selections loop back to menu without terminating
- **Program Termination**: Only occurs when user selects menu option 4 or unexpected error

---

**Last Updated**: 2026-12-08  
**Version**: 1.0

---

## Sequence Diagrams

### Overall System Interaction Flow

```mermaid
sequenceDiagram
    participant User
    participant Main as main.cob<br/>(MainProgram)
    participant Ops as operations.cob<br/>(Operations)
    participant Data as data.cob<br/>(DataProgram)

    User->>Main: Select Menu Option
    activate Main
    Main->>Ops: CALL Operations<br/>with operation type
    activate Ops
    
    alt Menu Option = TOTAL (View Balance)
        Ops->>Data: CALL with 'READ'
        activate Data
        Data->>Data: Retrieve STORAGE-BALANCE
        Data-->>Ops: Return balance
        deactivate Data
        Ops->>Ops: Format balance
        Ops-->>Main: Display current balance
    else Menu Option = CREDIT (Deposit)
        Main-->>User: Display "Enter credit amount"
        User->>Main: Enter amount
        Main->>Ops: Amount accepted
        Ops->>Data: CALL with 'READ'
        activate Data
        Data-->>Ops: Return current balance
        deactivate Data
        Ops->>Ops: ADD amount to balance
        Ops->>Data: CALL with 'WRITE'<br/>updated balance
        activate Data
        Data->>Data: Update STORAGE-BALANCE
        Data-->>Ops: Confirm update
        deactivate Data
        Ops-->>Main: Display new balance
    else Menu Option = DEBIT (Withdrawal)
        Main-->>User: Display "Enter debit amount"
        User->>Main: Enter amount
        Main->>Ops: Amount accepted
        Ops->>Data: CALL with 'READ'
        activate Data
        Data-->>Ops: Return current balance
        deactivate Data
        Ops->>Ops: Validate balance >= amount
        alt Sufficient Funds
            Ops->>Ops: SUBTRACT amount from balance
            Ops->>Data: CALL with 'WRITE'<br/>updated balance
            activate Data
            Data->>Data: Update STORAGE-BALANCE
            Data-->>Ops: Confirm update
            deactivate Data
            Ops-->>Main: Display new balance
        else Insufficient Funds
            Ops-->>Main: Display error message
        end
    end
    
    deactivate Ops
    Main-->>User: Return to menu
    deactivate Main
```

### View Balance (TOTAL Operation) Sequence

```mermaid
sequenceDiagram
    participant User
    participant Main as main.cob
    participant Ops as operations.cob
    participant Data as data.cob

    User->>Main: Select Option 1
    Main->>Ops: CALL 'Operations'<br/>with 'TOTAL '
    activate Ops
    Ops->>Ops: Set OPERATION-TYPE = 'TOTAL '
    Ops->>Data: CALL 'DataProgram'<br/>with 'READ'
    activate Data
    Data->>Data: MOVE STORAGE-BALANCE<br/>to BALANCE
    Data-->>Ops: Return BALANCE
    deactivate Data
    Ops->>Ops: Display current balance
    Ops-->>Main: GOBACK
    deactivate Ops
    Main-->>User: Show balance &<br/>return to menu
```

### Credit Account (CREDIT Operation) Sequence

```mermaid
sequenceDiagram
    participant User
    participant Main as main.cob
    participant Ops as operations.cob
    participant Data as data.cob

    User->>Main: Select Option 2
    Main->>Ops: CALL 'Operations'<br/>with 'CREDIT'
    activate Ops
    Ops->>Ops: Set OPERATION-TYPE = 'CREDIT'
    Ops-->>User: "Enter credit amount"
    User->>Ops: Provide AMOUNT
    Ops->>Ops: ACCEPT AMOUNT
    Ops->>Data: CALL 'DataProgram'<br/>with 'READ'
    activate Data
    Data-->>Ops: Return current BALANCE
    deactivate Data
    Ops->>Ops: ADD AMOUNT to<br/>FINAL-BALANCE
    Ops->>Data: CALL 'DataProgram'<br/>with 'WRITE'<br/>updated BALANCE
    activate Data
    Data->>Data: MOVE BALANCE to<br/>STORAGE-BALANCE
    Data-->>Ops: Confirm
    deactivate Data
    Ops->>Ops: Display "Amount credited"<br/>and new balance
    Ops-->>Main: GOBACK
    deactivate Ops
    Main-->>User: Return to menu
```

### Debit Account (DEBIT Operation) Sequence

```mermaid
sequenceDiagram
    participant User
    participant Main as main.cob
    participant Ops as operations.cob
    participant Data as data.cob

    User->>Main: Select Option 3
    Main->>Ops: CALL 'Operations'<br/>with 'DEBIT '
    activate Ops
    Ops->>Ops: Set OPERATION-TYPE = 'DEBIT '
    Ops-->>User: "Enter debit amount"
    User->>Ops: Provide AMOUNT
    Ops->>Ops: ACCEPT AMOUNT
    Ops->>Data: CALL 'DataProgram'<br/>with 'READ'
    activate Data
    Data-->>Ops: Return current BALANCE
    deactivate Data
    Ops->>Ops: IF BALANCE >= AMOUNT
    alt Validation: Sufficient Funds
        Ops->>Ops: SUBTRACT AMOUNT from<br/>FINAL-BALANCE
        Ops->>Data: CALL 'DataProgram'<br/>with 'WRITE'<br/>updated BALANCE
        activate Data
        Data->>Data: MOVE BALANCE to<br/>STORAGE-BALANCE
        Data-->>Ops: Confirm
        deactivate Data
        Ops->>Ops: Display "Amount debited"<br/>and new balance
    else Validation: Insufficient Funds
        Ops->>Ops: Display error:<br/>"Insufficient funds"
    end
    Ops-->>Main: GOBACK
    deactivate Ops
    Main-->>User: Return to menu
```

### Data Storage Model

```mermaid
graph LR
    A["WORKING-STORAGE<br/>STORAGE-BALANCE<br/>PIC 9(6)V99<br/>(Initial: 1000.00)"] -->|READ| B["Operations Module<br/>FINAL-BALANCE"]
    B -->|WRITE| A
    B -->|Display| C["User Interface<br/>Show Balance"]
    D["User Input<br/>Amount"] -->|Add or Subtract| B
```
