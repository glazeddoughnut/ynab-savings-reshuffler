import {
    calculateReshuffle,
    convertAmount
} from './reshuffler-calculations.mjs';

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

const clientId = 'StgBpyLMILlKbMk0QwA1iWeeQJ6RjV-DljlJYC-s1-k';
const redirectUri = window.location.origin + window.location.pathname;
const apiUrl = 'https://api.ynab.com/v1';
const tokenKey = 'ynab_reshuffler_access_token';

let token = null;

function authorize() {
    const state = crypto.randomUUID();

    sessionStorage.setItem('ynab_oauth_state', state);

    const params = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUri,
        response_type: 'token',
        scope: 'read-only',
        state
    });

    window.location.replace(
        `https://app.ynab.com/oauth/authorize?${params}`
    );
}

function findToken() {
    const params = new URLSearchParams(
        window.location.hash.substring(1));

    if (params.has('access_token') || params.has('error')) {
        history.replaceState(null, '', window.location.pathname);

        const expectedState =
            sessionStorage.getItem('ynab_oauth_state');

        sessionStorage.removeItem('ynab_oauth_state');

        if (!expectedState || params.get('state') !== expectedState) {
            throw new Error('Invalid authorization state.');
        }

        if (params.has('error')) {
            throw new Error('YNAB authorization failed.');
        }

        const accessToken = params.get('access_token');

        sessionStorage.setItem(tokenKey, accessToken);

        return accessToken;
    }

    return sessionStorage.getItem(tokenKey);
}

async function ynabGet(path) {
    const response = await fetch(`${apiUrl}${path}`, {
        headers: {
            Authorization: `Bearer ${token}`
        }
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(
            result.error?.detail ?? `YNAB API error: ${response.status}`
        );
    }

    return result.data;
}

function showError(error) {
    document.getElementById('error-message').textContent =
        error.message;

    showSection('error');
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

function resetToken() {
    sessionStorage.removeItem(tokenKey);
    token = null;
    showSection('authorization');
}

async function initialize() {
    try {
        token = findToken();

        if (token) {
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
            <td class="highlight-balance">${convertAmount(totalChecking)}</td>
            <td class="highlight-balance">${convertAmount(totalSavings)}</td>
            <td></td>
            <td></td>
            <td class="highlight-balance">${convertAmount(totalRequest)}</td>
        </tr>
        <tr>
            <td>Accounts</td>
            <td>${convertAmount(totalCheckingAccount)}</td>
            <td class="highlight-balance">${convertAmount(totalSavingsBudgetAccount)}</td>
            <td class="highlight-balance">${convertAmount(totalSavingsTrackingAccount)}</td>
            <td class="highlight-balance">${convertAmount(totalSavingsAccount)}</td>
            <td>${convertAmount(totalAccounts)}</td>
        </tr>
        <tr>
            <td>Difference</td>
            <td>${convertAmount(checkingDifference)}</td>
            <td>${convertAmount(savingsDifference)}</td>
            <td></td>
            <td></td>
            <td></td>
        </tr>
    `;

    const recommendation =
        document.getElementById('transfer-recommendation');

    recommendation.hidden = !transferDirection;

    if (transferDirection === 'savingsToChecking') {
        recommendation.textContent =
            `Please move ${convertAmount(transferAmount)} ` +
            `from savings to checking at the bank to cover all budgeted amounts.`;
    } else if (transferDirection === 'checkingToSavings') {
        recommendation.textContent =
            `Please move ${convertAmount(transferAmount)} ` +
            `from checking to savings at the bank to earn more interest.`;
    } else {
        recommendation.textContent = '';
    }

    document.getElementById('cleared-savings').textContent =
        convertAmount(clearedSavingsBudgetAccount +
            clearedSavingsTrackingAccount);

    document.getElementById('cleared-checking').textContent =
        convertAmount(clearedCheckingAccount);
}

document.getElementById('authorize-button')
    .addEventListener('click', authorize);

document.getElementById('retry-button')
    .addEventListener('click', resetToken);

initialize();