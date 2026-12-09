export function getInterestingExpenses(
    categoryGroups,
    transactions,
    bigTicketThreshold = 500000
) {
    const categoryLookup = new Map();

    for (const group of categoryGroups) {
        for (const category of group.categories) {
            categoryLookup.set(category.id, {
                category: category.name,
                categoryGroup: group.name
            });
        }
    }

    return transactions
        .filter(t => !t.deleted)
        .filter(t => t.amount < 0)
        .filter(t => t.transfer_account_id == null)
        .filter(t => t.category_id != null)
        .filter(t => categoryLookup.has(t.category_id))
        .filter(t => Math.abs(t.amount) >= bigTicketThreshold)
        .map(t => ({
            category: categoryLookup.get(t.category_id).category,
            description: t.memo ?? t.payee_name,
            amount: Math.abs(t.amount),
            date: t.date
        }))
        .sort((a, b) => b.date.localeCompare(a.date));
}

export function calculateSavingsSummary(
    currentSavingsBalance,
    savingsTransactions,
    interestingExpenses,
    today
) {
    const transactions = savingsTransactions
        .filter(t => !t.deleted);

    function getBalanceAtEndOf(date) {
        const activityAfterDate = transactions
            .filter(t => t.date > date)
            .reduce((sum, t) => sum + t.amount, 0);

        return currentSavingsBalance - activityAfterDate;
    }

    const months = new Map();

    for (const expense of interestingExpenses) {
        const month = expense.date.substring(0, 7);

        if (!months.has(month)) {
            months.set(month, []);
        }

        months.get(month).push(expense);
    }

    return [...months.entries()]
        .sort(([a], [b]) => b.localeCompare(a))
        .map(([month, expenses]) => {
            const monthStart = `${month}-01`;

            const monthEnd = getMonthEnd(monthStart);

            const effectiveMonthEnd =
                monthEnd > today ? today : monthEnd;

            const startingBalance =
                getBalanceAtEndOf(addDays(monthStart, -1));

            const endingBalance =
                getBalanceAtEndOf(effectiveMonthEnd);

            return {
                month,
                startingBalance,
                endingBalance,
                change: endingBalance - startingBalance,
                expenses: [...expenses].sort(
                    (a, b) => b.date.localeCompare(a.date))
            };
        });
}

function addDays(date, days) {
    const result = new Date(`${date}T00:00:00Z`);

    result.setUTCDate(result.getUTCDate() + days);

    return result.toISOString().substring(0, 10);
}

function getMonthEnd(monthStart) {
    const result = new Date(`${monthStart}T00:00:00Z`);

    result.setUTCMonth(result.getUTCMonth() + 1);
    result.setUTCDate(0);

    return result.toISOString().substring(0, 10);
}