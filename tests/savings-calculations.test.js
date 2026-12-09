import test from 'node:test';
import assert from 'node:assert/strict';

import {
    getInterestingExpenses,
    calculateSavingsSummary
} from '../public/savings-calculations.js';

const categoryGroups = [
    {
        name: 'Sinking Funds',
        categories: [
            { id: 'car', name: 'Car Repairs' },
            { id: 'home', name: 'Home Repairs' }
        ]
    }
];

function transaction(overrides = {}) {
    return {
        deleted: false,
        amount: -750000,
        transfer_account_id: null,
        category_id: 'car',
        memo: 'New tires',
        payee_name: 'Tire Shop',
        date: '2026-11-15',
        ...overrides
    };
}

test('includes qualifying expenses and converts category IDs', () => {
    const result = getInterestingExpenses(
        categoryGroups,
        [transaction()]
    );

    assert.deepEqual(result, [
        {
            category: 'Car Repairs',
            description: 'New tires',
            amount: 750000,
            date: '2026-11-15'
        }
    ]);
});

test('includes expenses exactly at the threshold', () => {
    const result = getInterestingExpenses(categoryGroups, [
        transaction({ amount: -500000 })
    ]);

    assert.equal(result.length, 1);
});

test('excludes nonqualifying transactions', () => {
    const result = getInterestingExpenses(categoryGroups, [
        transaction({ amount: -499999 }),
        transaction({ amount: 750000 }),
        transaction({ deleted: true }),
        transaction({ transfer_account_id: 'savings' }),
        transaction({ category_id: null }),
        transaction({ category_id: 'unknown' })
    ]);

    assert.deepEqual(result, []);
});

test('supports a custom big-ticket threshold', () => {
    const result = getInterestingExpenses(
        categoryGroups,
        [transaction({ amount: -300000 })],
        250000
    );

    assert.equal(result.length, 1);
});

test('uses payee name when memo is null', () => {
    const result = getInterestingExpenses(categoryGroups, [
        transaction({ memo: null })
    ]);

    assert.equal(result[0].description, 'Tire Shop');
});

test('sorts expenses newest first', () => {
    const result = getInterestingExpenses(categoryGroups, [
        transaction({ date: '2026-11-01' }),
        transaction({ date: '2026-11-20' })
    ]);

    assert.equal(result[0].date, '2026-11-20');
});

test('reconstructs historical monthly savings balances', () => {
    const expenses = getInterestingExpenses(categoryGroups, [
        transaction({ date: '2026-11-15' }),
        transaction({ date: '2026-12-03' })
    ]);

    const savingsTransactions = [
        { date: '2026-11-10', amount: 1000000 },
        { date: '2026-11-20', amount: -2000000 },
        { date: '2026-12-05', amount: 500000 }
    ];

    const result = calculateSavingsSummary(
        9500000,
        savingsTransactions,
        expenses,
        '2026-12-09'
    );

    assert.equal(result.length, 2);

    const [december, november] = result;

    assert.equal(december.month, '2026-12');
    assert.equal(december.startingBalance, 9000000);
    assert.equal(december.endingBalance, 9500000);
    assert.equal(december.change, 500000);

    assert.equal(november.month, '2026-11');
    assert.equal(november.startingBalance, 10000000);
    assert.equal(november.endingBalance, 9000000);
    assert.equal(november.change, -1000000);
});

test('excludes deleted savings transactions', () => {
    const expenses = getInterestingExpenses(categoryGroups, [
        transaction()
    ]);

    const result = calculateSavingsSummary(
        10000000,
        [
            {
                date: '2026-11-20',
                amount: -2000000,
                deleted: true
            }
        ],
        expenses,
        '2026-11-30'
    );

    assert.equal(result[0].startingBalance, 10000000);
    assert.equal(result[0].endingBalance, 10000000);
    assert.equal(result[0].change, 0);
});

test('groups multiple expenses into a single month', () => {
    const expenses = getInterestingExpenses(categoryGroups, [
        transaction({ date: '2026-11-01' }),
        transaction({ date: '2026-11-15' })
    ]);

    const result = calculateSavingsSummary(
        10000000,
        [],
        expenses,
        '2026-11-30'
    );

    assert.equal(result.length, 1);
    assert.equal(result[0].expenses.length, 2);
    assert.equal(result[0].expenses[0].date, '2026-11-15');
});

test('returns empty summary when no expenses qualify', () => {
    const result = calculateSavingsSummary(
        10000000,
        [],
        [],
        '2026-12-09'
    );

    assert.deepEqual(result, []);
});

test('handles month boundaries across calendar years', () => {
    const expenses = getInterestingExpenses(categoryGroups, [
        transaction({ date: '2025-12-31' }),
        transaction({ date: '2026-01-01' })
    ]);

    const result = calculateSavingsSummary(
        9000000,
        [
            { date: '2025-12-31', amount: -500000 },
            { date: '2026-01-01', amount: -500000 }
        ],
        expenses,
        '2026-01-15'
    );

    assert.equal(result[0].month, '2026-01');
    assert.equal(result[0].startingBalance, 9500000);
    assert.equal(result[0].endingBalance, 9000000);

    assert.equal(result[1].month, '2025-12');
    assert.equal(result[1].startingBalance, 10000000);
    assert.equal(result[1].endingBalance, 9500000);
});