import { authorize, findToken, clearToken, ynabGet } from './ynab-api.js';
import { calculateReshuffle } from './reshuffler-calculations.js';
import { formatCurrency } from './ynab-formatters.js';

function showSection(sectionId) {
    const sections = [
        'loading',
        'error',
        'authorization',
        'results'
    ];

    for (const id of sections) {
        document.getElementById(id).hidden = id !== sectionId;
    }
}

function showError(error) {
    document.getElementById('error-message').textContent =
        error.message;

    showSection('error');
}

function resetToken() {
    clearToken();
    showSection('authorization');
}

async function loadDefaultPlan() {
    showSection('loading');

    try {
        const [categories, accounts] = await Promise.all([
            ynabGet('/plans/default/categories'),
            ynabGet('/plans/default/accounts')
        ]);

        const results = calculateReshuffle(
            categories.category_groups,
            accounts.accounts
        );

        renderResults(results);

        showSection('results');
    } catch (error) {
        showError(error);
    }
}

async function initialize() {
    try {
        if (findToken()) {
            await loadDefaultPlan();
        } else {
            showSection('authorization');
        }
    } catch (error) {
        showError(error);
    }
}

function renderResults(result) {
    const {
        totalChecking,
        totalSavings,
        totalRequest,
        totalCheckingAccount,
        totalSavingsBudgetAccount,
        totalSavingsTrackingAccount,
        clearedCheckingAccount,
        clearedSavingsBudgetAccount,
        clearedSavingsTrackingAccount,
        checkingDifference,
        transferAmount,
        transferDirection
    } = result;

    const totalSavingsAccount =
        totalSavingsBudgetAccount + totalSavingsTrackingAccount;

    const totalAccounts =
        totalCheckingAccount + totalSavingsAccount;

    const savingsDifference =
        totalSavingsBudgetAccount - totalSavings;

    const body = document.getElementById('results-body');

    body.innerHTML = `
        <tr>
            <td>Budget</td>
            <td class="highlight-balance">${formatCurrency(totalChecking)}</td>
            <td class="highlight-balance">${formatCurrency(totalSavings)}</td>
            <td></td>
            <td></td>
            <td class="highlight-balance">${formatCurrency(totalRequest)}</td>
        </tr>
        <tr>
            <td>Accounts</td>
            <td>${formatCurrency(totalCheckingAccount)}</td>
            <td class="highlight-balance">${formatCurrency(totalSavingsBudgetAccount)}</td>
            <td class="highlight-balance">${formatCurrency(totalSavingsTrackingAccount)}</td>
            <td class="highlight-balance">${formatCurrency(totalSavingsAccount)}</td>
            <td>${formatCurrency(totalAccounts)}</td>
        </tr>
        <tr>
            <td>Difference</td>
            <td>${formatCurrency(checkingDifference)}</td>
            <td>${formatCurrency(savingsDifference)}</td>
            <td></td>
            <td></td>
            <td></td>
        </tr>
    `;

    const recommendation =
        document.getElementById('transfer-recommendation');

    recommendation.hidden = !transferDirection;

    recommendation.classList.toggle(
        'savings-to-checking',
        transferDirection === 'savingsToChecking'
    );

    recommendation.classList.toggle(
        'checking-to-savings',
        transferDirection === 'checkingToSavings'
    );

    if (transferDirection === 'savingsToChecking') {
        recommendation.textContent =
            `Please move ${formatCurrency(transferAmount)} ` +
            `from savings to checking at the bank to cover all budgeted amounts.`;
    } else if (transferDirection === 'checkingToSavings') {
        recommendation.textContent =
            `Please move ${formatCurrency(transferAmount)} ` +
            `from checking to savings at the bank to earn more interest.`;
    } else {
        recommendation.textContent = '';
    }

    document.getElementById('cleared-savings').textContent =
        formatCurrency(clearedSavingsBudgetAccount +
            clearedSavingsTrackingAccount);

    document.getElementById('cleared-checking').textContent =
        formatCurrency(clearedCheckingAccount);
}

document.getElementById('authorize-button')
    .addEventListener('click', authorize);

document.getElementById('retry-button')
    .addEventListener('click', resetToken);

initialize();