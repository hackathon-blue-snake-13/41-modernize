'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const test = require('node:test');
const { Account } = require('./index');

const MENU = [
  '--------------------------------',
  'Account Management System',
  '1. View Balance',
  '2. Credit Account',
  '3. Debit Account',
  '4. Exit',
  '--------------------------------',
  'Enter your choice (1-4): ',
  '',
].join('\n');
const EXIT = 'Exiting the program. Goodbye!';
const INVALID_AMOUNT =
  'Invalid amount. Enter a non-negative number with at most two decimal places.';
const OVERFLOW = 'Credit would exceed the maximum balance of 999999.99.';
const INSUFFICIENT = 'Insufficient funds for this debit.';

function runSession(input) {
  const result = spawnSync(process.execPath, [path.join(__dirname, 'index.js')], {
    input,
    encoding: 'utf8',
    timeout: 5000,
  });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  return result.stdout;
}

function resultLines(output) {
  return output.split(MENU).join('').split('\n').filter((line) =>
    line !== '' && line !== 'Enter credit amount: ' && line !== 'Enter debit amount: ',
  );
}

test('credits and debits preserve exact cents and allow zero amounts', () => {
  const account = new Account();
  for (let index = 0; index < 10; index += 1) {
    account.credit('0.10');
  }
  assert.equal(account.getBalance(), 100100);
  assert.equal(account.debit('0.01'), 100099);
  assert.equal(account.credit('0'), 100099);
  assert.equal(account.debit('0.00'), 100099);
});

test('TC-025, TC-026, TC-028, TC-033, TC-034, TC-038, TC-045: debit boundaries (unit)', () => {
  const account = new Account();
  for (const amount of ['1000.01', '1500.00', '2000.00']) {
    assert.throws(() => account.debit(amount), { name: 'RangeError', message: INSUFFICIENT });
    assert.equal(account.getBalance(), 100000);
  }
  assert.equal(account.debit('1000'), 0);
  assert.throws(() => account.debit('0.01'), { name: 'RangeError', message: INSUFFICIENT });
  assert.equal(account.getBalance(), 0);
  assert.equal(account.credit('0.01'), 1);
});

test('TC-019, TC-035: overflow credits are rejected (approved Node.js deviation, unit)', () => {
  const initialAccount = new Account();
  assert.throws(() => initialAccount.credit('999000.00'), { name: 'RangeError', message: OVERFLOW });
  assert.equal(initialAccount.getBalance(), 100000);

  const account = new Account();
  assert.equal(account.credit('998999.99'), 99999999);
  for (const amount of ['500.00', '0.01']) {
    assert.throws(() => account.credit(amount), { name: 'RangeError', message: OVERFLOW });
    assert.equal(account.getBalance(), 99999999);
  }
});

test('TC-042: invalid amounts cannot change the balance (unit)', () => {
  for (const amount of ['-1', 'abc', '', '1.001', '100.125', '1e2', 'NaN', 'Infinity']) {
    for (const operation of ['credit', 'debit']) {
      const account = new Account();
      assert.throws(() => account[operation](amount), {
        name: 'TypeError',
        message: INVALID_AMOUNT,
      });
      assert.equal(account.getBalance(), 100000);
    }
  }
  for (const amount of ['1000000', '9'.repeat(400)]) {
    for (const operation of ['credit', 'debit']) {
      const account = new Account();
      assert.throws(() => account[operation](amount), {
        name: 'RangeError',
        message: 'Amount must not exceed 999999.99.',
      });
      assert.equal(account.getBalance(), 100000);
    }
  }
});

test('TC-010, TC-013, TC-016: initial and repeated balance reads (unit)', () => {
  const account = new Account();
  assert.equal(account.getBalance(), 100000);
  assert.equal(account.getBalance(), 100000);
  assert.equal(account.debit('1000.00'), 0);
});

test('TC-032: insufficient funds after a debit leave the balance unchanged (unit)', () => {
  const account = new Account();
  assert.equal(account.debit('500.00'), 50000);
  assert.throws(() => account.debit('600.00'), { name: 'RangeError', message: INSUFFICIENT });
  assert.equal(account.getBalance(), 50000);
});

const accountScenarios = [
  ['TC-011, TC-017: credit 500.00', [['credit', '500.00', 150000]]],
  ['TC-014: credit 250.00', [['credit', '250.00', 125000]]],
  ['TC-015: debit 150.00', [['debit', '150.00', 85000]]],
  ['TC-018: credit one cent', [['credit', '0.01', 100001]]],
  ['TC-020: credit zero', [['credit', '0.00', 100000]]],
  ['TC-021: consecutive credits', [['credit', '100.00', 110000], ['credit', '200.00', 130000]]],
  ['TC-022, TC-040: credit a decimal amount', [['credit', '250.50', 125050]]],
  ['TC-023: credit a fractional balance', [['credit', '0.50', 100050], ['credit', '0.25', 100075]]],
  ['TC-024: debit 300.00', [['debit', '300.00', 70000]]],
  ['TC-027: debit one cent', [['debit', '0.01', 99999]]],
  ['TC-029: consecutive debits', [['debit', '100.00', 90000], ['debit', '200.00', 70000]]],
  ['TC-030: debit a decimal amount', [['debit', '275.50', 72450]]],
  ['TC-031: debit a fractional balance', [['credit', '0.50', 100050], ['debit', '0.25', 100025]]],
  ['TC-036: read before and after a credit', [['credit', '500.00', 150000], ['credit', '100.00', 160000]]],
  ['TC-037: credit then debit', [['credit', '500.00', 150000], ['debit', '200.00', 130000]]],
  ['TC-041: whole-number credit and debit', [['credit', '500', 150000], ['debit', '500', 100000]]],
  ['TC-043: mixed transactions', [
    ['credit', '500', 150000],
    ['debit', '100', 140000],
    ['credit', '300', 170000],
    ['debit', '200', 150000],
    ['debit', '50', 145000],
  ]],
  ['TC-044: reach the maximum through repeated credits', [
    ['credit', '500000.00', 50100000],
    ['credit', '498999.99', 99999999],
  ]],
];

for (const [name, steps] of accountScenarios) {
  test(`${name} (unit)`, () => {
    const account = new Account();
    for (const [operation, amount, balance] of steps) {
      assert.equal(account[operation](amount), balance);
      assert.equal(account.getBalance(), balance);
    }
  });
}

test('TC-001, TC-002, TC-003, TC-004, TC-005, TC-009, TC-010, TC-012, TC-013, TC-017: menu and operations', () => {
  const output = runSession('1\n2\n500.00\n3\n200.00\n3\n5000.00\n1\n4\n');
  assert.deepEqual(output.split(MENU), [
    '',
    'Current balance: 001000.00\n',
    'Enter credit amount: \nAmount credited. New balance: 001500.00\n',
    'Enter debit amount: \nAmount debited. New balance: 001300.00\n',
    'Enter debit amount: \nInsufficient funds for this debit.\n',
    'Current balance: 001300.00\n',
    `${EXIT}\n`,
  ]);
});

test('TC-006, TC-007, TC-008, TC-047: invalid choices redisplay the menu and allow retry', () => {
  const output = runSession('5\n1\nA\n12\n1\n4\n');
  assert.deepEqual(output.split(MENU), [
    '',
    'Invalid choice, please select 1-4.\n',
    'Current balance: 001000.00\n',
    'Invalid choice, please select 1-4.\n',
    'Invalid choice, please select 1-4.\n',
    'Current balance: 001000.00\n',
    `${EXIT}\n`,
  ]);
});

const planScenarios = [
  {
    name: 'TC-011: view balance after crediting 500.00',
    input: ['2', '500.00', '1'],
    expected: ['Amount credited. New balance: 001500.00', 'Current balance: 001500.00'],
  },
  {
    name: 'TC-014: view balance after crediting 250.00',
    input: ['2', '250.00', '1'],
    expected: ['Amount credited. New balance: 001250.00', 'Current balance: 001250.00'],
  },
  {
    name: 'TC-015: view balance after debiting 150.00',
    input: ['3', '150.00', '1'],
    expected: ['Amount debited. New balance: 000850.00', 'Current balance: 000850.00'],
  },
  {
    name: 'TC-016: repeated balance queries do not change the balance',
    input: ['1', '1'],
    expected: ['Current balance: 001000.00', 'Current balance: 001000.00'],
  },
  {
    name: 'TC-018: credit one cent',
    input: ['2', '0.01'],
    expected: ['Amount credited. New balance: 001000.01'],
  },
  {
    name: 'TC-019: reject the planned overflow credit (approved Node.js deviation)',
    input: ['2', '999000.00', '1'],
    expected: [OVERFLOW, 'Current balance: 001000.00'],
  },
  {
    name: 'TC-020: credit zero',
    input: ['2', '0.00'],
    expected: ['Amount credited. New balance: 001000.00'],
  },
  {
    name: 'TC-021: multiple credits accumulate',
    input: ['2', '100.00', '2', '200.00', '1'],
    expected: [
      'Amount credited. New balance: 001100.00',
      'Amount credited. New balance: 001300.00',
      'Current balance: 001300.00',
    ],
  },
  {
    name: 'TC-022, TC-040: credit a decimal amount accurately',
    input: ['2', '250.50'],
    expected: ['Amount credited. New balance: 001250.50'],
  },
  {
    name: 'TC-023: credit preserves cents in an existing fractional balance',
    input: ['2', '0.50', '2', '0.25'],
    expected: ['Amount credited. New balance: 001000.50', 'Amount credited. New balance: 001000.75'],
  },
  {
    name: 'TC-024: debit an amount covered by the balance',
    input: ['3', '300.00'],
    expected: ['Amount debited. New balance: 000700.00'],
  },
  {
    name: 'TC-025, TC-028, TC-045: debit the exact balance and reject a subsequent debit',
    input: ['3', '1000.00', '3', '0.01', '1'],
    expected: ['Amount debited. New balance: 000000.00', INSUFFICIENT, 'Current balance: 000000.00'],
  },
  {
    name: 'TC-026, TC-033: reject a debit greater than the balance',
    input: ['3', '1500.00', '1'],
    expected: [INSUFFICIENT, 'Current balance: 001000.00'],
  },
  {
    name: 'TC-027: debit one cent',
    input: ['3', '0.01'],
    expected: ['Amount debited. New balance: 000999.99'],
  },
  {
    name: 'TC-029: multiple debits accumulate',
    input: ['3', '100.00', '3', '200.00', '1'],
    expected: [
      'Amount debited. New balance: 000900.00',
      'Amount debited. New balance: 000700.00',
      'Current balance: 000700.00',
    ],
  },
  {
    name: 'TC-030: debit a decimal amount accurately',
    input: ['3', '275.50'],
    expected: ['Amount debited. New balance: 000724.50'],
  },
  {
    name: 'TC-031: debit preserves cents in an existing fractional balance',
    input: ['2', '0.50', '3', '0.25'],
    expected: ['Amount credited. New balance: 001000.50', 'Amount debited. New balance: 001000.25'],
  },
  {
    name: 'TC-032: reject an insufficient-funds debit from a 500.00 balance',
    input: ['3', '500.00', '3', '600.00', '1'],
    expected: ['Amount debited. New balance: 000500.00', INSUFFICIENT, 'Current balance: 000500.00'],
  },
  {
    name: 'TC-034, TC-038: a failed debit leaves the balance unchanged',
    input: ['3', '2000.00', '1'],
    expected: [INSUFFICIENT, 'Current balance: 001000.00'],
  },
  {
    name: 'TC-035: reject credit at the maximum balance (approved Node.js deviation)',
    input: ['2', '998999.99', '2', '500.00', '1'],
    expected: ['Amount credited. New balance: 999999.99', OVERFLOW, 'Current balance: 999999.99'],
  },
  {
    name: 'TC-036: views reflect the balance before and after a credit',
    input: ['2', '500.00', '1', '2', '100.00', '1'],
    expected: [
      'Amount credited. New balance: 001500.00',
      'Current balance: 001500.00',
      'Amount credited. New balance: 001600.00',
      'Current balance: 001600.00',
    ],
  },
  {
    name: 'TC-037: sequential credit and debit maintain state',
    input: ['2', '500.00', '3', '200.00', '1'],
    expected: [
      'Amount credited. New balance: 001500.00',
      'Amount debited. New balance: 001300.00',
      'Current balance: 001300.00',
    ],
  },
  {
    name: 'TC-041: whole-number amounts are processed as currency',
    input: ['2', '500', '3', '500', '1'],
    expected: [
      'Amount credited. New balance: 001500.00',
      'Amount debited. New balance: 001000.00',
      'Current balance: 001000.00',
    ],
  },
  {
    name: 'TC-042: reject fractional cents without changing the balance',
    input: ['2', '100.125', '3', '100.125', '1'],
    expected: [INVALID_AMOUNT, INVALID_AMOUNT, 'Current balance: 001000.00'],
  },
  {
    name: 'TC-043: mixed transactions produce the correct final balance',
    input: ['2', '500', '3', '100', '2', '300', '3', '200', '3', '50', '1'],
    expected: [
      'Amount credited. New balance: 001500.00',
      'Amount debited. New balance: 001400.00',
      'Amount credited. New balance: 001700.00',
      'Amount debited. New balance: 001500.00',
      'Amount debited. New balance: 001450.00',
      'Current balance: 001450.00',
    ],
  },
  {
    name: 'TC-044: reach the maximum through repeated credits without overflow',
    input: ['2', '500000.00', '2', '498999.99', '2', '0.01', '1'],
    expected: [
      'Amount credited. New balance: 501000.00',
      'Amount credited. New balance: 999999.99',
      OVERFLOW,
      'Current balance: 999999.99',
    ],
  },
];

for (const { name, input, expected } of planScenarios) {
  test(name, () => {
    const output = runSession([...input, '4', ''].join('\n'));
    assert.deepEqual(resultLines(output), [...expected, EXIT]);
  });
}

test('CLI preserves the exact maximum balance and rejects overflow', () => {
  const output = runSession('2\n998999.99\n2\n0.01\n1\n3\n999999.99\n1\n4\n');
  assert.ok(output.includes('Amount credited. New balance: 999999.99'));
  assert.ok(output.includes('Credit would exceed the maximum balance of 999999.99.'));
  assert.ok(output.includes('Current balance: 999999.99'));
  assert.ok(output.includes('Amount debited. New balance: 000000.00'));
  assert.ok(output.includes('Current balance: 000000.00'));
});

test('TC-039, TC-046: a new process starts with a fresh in-memory balance', () => {
  const first = runSession('2\n250.50\n3\n100.00\n1\n4\n');
  assert.deepEqual(resultLines(first), [
    'Amount credited. New balance: 001250.50',
    'Amount debited. New balance: 001150.50',
    'Current balance: 001150.50',
    EXIT,
  ]);
  assert.deepEqual(resultLines(runSession('1\n4\n')), ['Current balance: 001000.00', EXIT]);
});

test('CLI reports invalid amounts without changing the balance', () => {
  const output = runSession('2\n-1\n3\nabc\n2\n1000000\n1\n4\n');
  assert.deepEqual(resultLines(output), [
    INVALID_AMOUNT,
    INVALID_AMOUNT,
    'Amount must not exceed 999999.99.',
    'Current balance: 001000.00',
    EXIT,
  ]);
});

test('EOF at either prompt exits without hanging or applying a transaction', () => {
  for (const input of ['', '2\n', '3\n']) {
    const output = runSession(input);
    assert.ok(output.includes('Input closed. Exiting the program.'));
    assert.ok(!output.includes('Amount credited.'));
    assert.ok(!output.includes('Amount debited.'));
  }
});
