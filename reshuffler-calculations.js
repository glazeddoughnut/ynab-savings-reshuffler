export function calculateReshuffle(categoryGroups, accounts) {
    const notCheckingMarker = "==Below Is Not Checking==";
    const savingsMarker = "==Below is Savings==";

    let totalChecking = 0;
    let totalSavings = 0;
    let isChecking = true;
    let isSavings = false;

    for (const group of categoryGroups) {
        if (group.name === notCheckingMarker) {
            isChecking = false;
        }

        if (group.name === savingsMarker) {
            isSavings = true;
        }

        if (group.hidden !== false ||
            group.name === "Internal Master Category") {
            continue;
        }

        const balance = group.categories.reduce(
            (sum, category) => sum + category.balance, 0);

        if (isChecking) {
            totalChecking += balance;
        }

        if (isSavings) {
            totalSavings += balance;
        }
    }

    const checkingAccounts = accounts.filter(
        a => a.note && a.note.includes("YSRC"));

    const savingsBudgetAccounts = accounts.filter(
        a => a.note && a.note.includes("YSRS") && a.on_budget);

    const savingsTrackingAccounts = accounts.filter(
        a => a.note && a.note.includes("YSRS") && !a.on_budget);

    const sumBalance = items =>
        items.reduce((sum, a) => sum + a.balance, 0);

    const sumCleared = items =>
        items.reduce((sum, a) => sum + a.cleared_balance, 0);

    const totalCheckingAccount = sumBalance(checkingAccounts);
    const checkingDifference = totalCheckingAccount - totalChecking;

    return {
        totalChecking,
        totalSavings,
        totalRequest: totalChecking + totalSavings,

        totalCheckingAccount,
        totalSavingsBudgetAccount: sumBalance(savingsBudgetAccounts),
        totalSavingsTrackingAccount: sumBalance(savingsTrackingAccounts),

        clearedCheckingAccount: sumCleared(checkingAccounts),
        clearedSavingsBudgetAccount: sumCleared(savingsBudgetAccounts),
        clearedSavingsTrackingAccount: sumCleared(savingsTrackingAccounts),

        checkingDifference,
        transferAmount: Math.abs(checkingDifference),
        transferDirection: checkingDifference < 0
            ? "savingsToChecking"
            : checkingDifference > 0
                ? "checkingToSavings"
                : null
    };
}

export function convertAmount(amount) {
    return (amount / 1000).toFixed(2);
}