'use strict';

const readline = require('node:readline');

const MAX_BALANCE_CENTS = 99999999;

function parseAmount(input) {
  const value = input.trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(value)) {
    throw new TypeError(
      'Invalid amount. Enter a non-negative number with at most two decimal places.',
    );
  }

  const [whole, fraction = ''] = value.split('.');
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  if (!Number.isSafeInteger(cents) || cents > MAX_BALANCE_CENTS) {
    throw new RangeError('Amount must not exceed 999999.99.');
  }
  return cents;
}

function formatBalance(cents) {
  const whole = String(Math.floor(cents / 100)).padStart(6, '0');
  const fraction = String(cents % 100).padStart(2, '0');
  return `${whole}.${fraction}`;
}

class Account {
  #balanceCents = 100000;

  getBalance() {
    return this.#balanceCents;
  }

  credit(input) {
    const amount = parseAmount(input);
    const balance = this.#balanceCents + amount;
    if (balance > MAX_BALANCE_CENTS) {
      throw new RangeError('Credit would exceed the maximum balance of 999999.99.');
    }
    this.#balanceCents = balance;
    return balance;
  }

  debit(input) {
    const amount = parseAmount(input);
    if (amount > this.#balanceCents) {
      throw new RangeError('Insufficient funds for this debit.');
    }
    this.#balanceCents -= amount;
    return this.#balanceCents;
  }
}

async function runApplication(input = process.stdin, output = process.stdout) {
  const account = new Account();
  const lines = readline.createInterface({ input, crlfDelay: Infinity });
  const iterator = lines[Symbol.asyncIterator]();
  const display = (message) => output.write(`${message}\n`);
  const accept = async (prompt) => {
    display(prompt);
    return iterator.next();
  };

  try {
    while (true) {
      display('--------------------------------');
      display('Account Management System');
      display('1. View Balance');
      display('2. Credit Account');
      display('3. Debit Account');
      display('4. Exit');
      display('--------------------------------');

      const choice = await accept('Enter your choice (1-4): ');
      if (choice.done) {
        display('Input closed. Exiting the program.');
        return;
      }

      switch (choice.value.trim()) {
        case '1':
          display(`Current balance: ${formatBalance(account.getBalance())}`);
          break;
        case '2':
        case '3': {
          const credit = choice.value.trim() === '2';
          const amount = await accept(
            credit ? 'Enter credit amount: ' : 'Enter debit amount: ',
          );
          if (amount.done) {
            display('Input closed. Exiting the program.');
            return;
          }

          let balance;
          try {
            balance = credit
              ? account.credit(amount.value)
              : account.debit(amount.value);
          } catch (error) {
            if (!(error instanceof TypeError || error instanceof RangeError)) {
              throw error;
            }
            display(error.message);
            break;
          }
          display(
            `Amount ${credit ? 'credited' : 'debited'}. New balance: ${formatBalance(balance)}`,
          );
          break;
        }
        case '4':
          display('Exiting the program. Goodbye!');
          return;
        default:
          display('Invalid choice, please select 1-4.');
      }
    }
  } finally {
    lines.close();
  }
}

if (require.main === module) {
  runApplication().catch((error) => {
    console.error('Account application failed:', error);
    process.exitCode = 1;
  });
}

module.exports = { Account, runApplication };
