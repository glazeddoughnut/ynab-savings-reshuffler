import { authorize, findToken, clearToken, ynabGet } from './ynab-api.js';
import {
  getInterestingExpenses,
  calculateSavingsSummary
} from './savings-calculations.js';

const savingsAccountName = 'Affinity MM Budget';
const lookbackDays = 360;
const bigTicketThreshold = 500000;

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD"
});

const monthFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC'
});

function formatCurrency(amount) {
  return currency.format(amount / 1000);
}

function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function showSection(sectionId) {
  const sections = [
    'loading',
    'authorization',
    'error',
    'months'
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

async function loadSavings() {
  showSection('loading');

  try {
    const today = new Date();
    const sinceDate = new Date(today);

    sinceDate.setDate(sinceDate.getDate() - lookbackDays);

    const [categories, accounts, transactions] =
      await Promise.all([
        ynabGet('/plans/default/categories'),
        ynabGet('/plans/default/accounts'),
        ynabGet(
          `/plans/default/transactions?since_date=${formatDate(sinceDate)}`
        )
      ]);

    const matchingAccounts = accounts.accounts.filter(
      a => !a.deleted &&
        a.name.toLowerCase() === savingsAccountName.toLowerCase()
    );

    if (matchingAccounts.length !== 1) {
      throw new Error(
        'Unable to identify a unique savings account.'
      );
    }

    const savingsAccount = matchingAccounts[0];

    const expenses = getInterestingExpenses(
      categories.category_groups,
      transactions.transactions,
      bigTicketThreshold
    );

    if (expenses.length === 0) {
      renderResults([]);
      showSection('months');
      return;
    }

    // Expenses are sorted newest first.
    const earliestMonth =
      expenses.at(-1).date.substring(0, 7) + '-01';

    const savingsTransactions = await ynabGet(
      `/plans/default/accounts/${savingsAccount.id}/transactions` +
      `?since_date=${earliestMonth}`
    );

    const summaries = calculateSavingsSummary(
      savingsAccount.balance,
      savingsTransactions.transactions,
      expenses,
      formatDate(today)
    );

    renderResults(summaries);
    showSection('months');

  } catch (error) {
    showError(error);
  }
}

function createElement(tag, className, text) {
  const element = document.createElement(tag);

  if (className) {
    element.className = className;
  }

  if (text != null) {
    element.textContent = text;
  }

  return element;
}

function renderResults(data) {
  const months = document.getElementById('months');

  months.replaceChildren();

  if (data.length === 0) {
    months.textContent =
      'No qualifying expenses were found.';
    return;
  }

  for (const month of data) {
    const section = createElement('section', 'month-card');
    const header = createElement('div', 'month-header');
    const title = createElement('div', 'month-title');

    const monthName = monthFormatter.format(
      new Date(`${month.month}-01T00:00:00Z`)
    );
    
    const changeClass =
      month.change >= 0 ? "positive" : "negative";

    const change =
      `${month.change >= 0 ? "+" : "-"}` +
      formatCurrency(Math.abs(month.change));

    title.append(
      createElement('h2', null, monthName),
      createElement('strong', changeClass, change)
    );

    const balance = createElement(
      'div',
      'balance',
      `Savings ${formatCurrency(month.startingBalance)} → ` +
      formatCurrency(month.endingBalance)
    );

    header.append(title, balance);

    const expenses = createElement('div', 'expenses');

    for (const expense of month.expenses) {
      const row = createElement('div', 'expense');
      const details = createElement('div');

      details.append(
        createElement('strong', null, expense.category),
        createElement('div', 'description', expense.description ?? '')
      );

      row.append(
        details,
        createElement('div', 'amount',
          formatCurrency(expense.amount))
      );

      expenses.append(row);
    }

    section.append(header, expenses);
    months.append(section);
  }
}

function resetToken() {
    clearToken();

    document.getElementById('months').replaceChildren();

    showSection('authorization');
}

async function initialize() {
    try {
        if (findToken()) {
            await loadSavings();
        } else {
            showSection('authorization');
        }
    } catch (error) {
        showError(error);
    }
}

document.getElementById('authorize-button')
    .addEventListener('click', authorize);

document.getElementById('retry-button')
    .addEventListener('click', resetToken);

initialize();