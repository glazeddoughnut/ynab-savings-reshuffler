import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
    calculateReshuffle,
    convertAmount
} from '../public/reshuffler-calculations.mjs';

function group(name, balance, hidden = false) {
    return {
        name,
        hidden,
        categories: [{ balance }]
    };
}

function account(note, balance, cleared_balance, on_budget = true) {
    return {
        note,
        balance,
        cleared_balance,
        on_budget
    };
}

const categoryGroups = [
    group("Groceries", 20000),
    group("Bills", 40000),
    group("Hidden", 999000, true),
    group("Internal Master Category", 999000),
    group("==Below Is Not Checking==", 0),
    group("Ignored", 999000),
    group("==Below is Savings==", 0),
    group("Emergency Fund", 50000)
];

function getAccounts(checkingBalance = 40000) {
    return [
        account("YSRC", checkingBalance, 35000),
        account("YSRS", 55000, 50000),
        account("YSRS", 20000, 18000, false),
        account(null, 999000, 999000)
    ];
}

test('Calculates budget totals', () => {
    const result = calculateReshuffle(
        categoryGroups, getAccounts());

    assert.equal(result.totalChecking, 60000);
    assert.equal(result.totalSavings, 50000);
    assert.equal(result.totalRequest, 110000);
});

test('Calculates account balances', () => {
    const result = calculateReshuffle(
        categoryGroups, getAccounts());

    assert.equal(result.totalCheckingAccount, 40000);
    assert.equal(result.totalSavingsBudgetAccount, 55000);
    assert.equal(result.totalSavingsTrackingAccount, 20000);
});

test('Calculates cleared balances for reconciliation', () => {
    const result = calculateReshuffle(
        categoryGroups, getAccounts());

    assert.equal(result.clearedCheckingAccount, 35000);
    assert.equal(result.clearedSavingsBudgetAccount, 50000);
    assert.equal(result.clearedSavingsTrackingAccount, 18000);
});

test('Recommends transferring from savings to checking', () => {
    const result = calculateReshuffle(
        categoryGroups, getAccounts(40000));

    assert.equal(result.transferDirection, 'savingsToChecking');
    assert.equal(result.transferAmount, 20000);
    assert.equal(result.checkingDifference, -20000);
});

test('Recommends transferring from checking to savings', () => {
    const result = calculateReshuffle(
        categoryGroups, getAccounts(80000));

    assert.equal(result.transferDirection, 'checkingToSavings');
    assert.equal(result.transferAmount, 20000);
    assert.equal(result.checkingDifference, 20000);
});

test('Recommends no transfer when checking is balanced', () => {
    const result = calculateReshuffle(
        categoryGroups, getAccounts(60000));

    assert.equal(result.transferDirection, null);
    assert.equal(result.transferAmount, 0);
});

test('Converts milliunits to currency', () => {
    assert.equal(convertAmount(123450), '123.45');
    assert.equal(convertAmount(-123450), '-123.45');
    assert.equal(convertAmount(0), '0.00');
});