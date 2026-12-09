<template>
  <div class="container">
    <h5>Categories</h5>
    <table class="table">
      <thead>
        <tr>
          <th>Location</th>
          <th>Checking</th>
          <th>Savings on Budget</th>
          <th>Savings off Budget</th>
          <th>Total Savings</th>
          <th>Total</th>
        </tr>
      </thead>
      <tbody v-for="category_group in category_groups" v-bind:key="category_group.id">
        <!-- <tr>
          <td>{{ category_group.name }}</td>
          <td></td>
          <td>{{ convertMilliUnitsToCurrencyAmount(category_group.categories.reduce((acc, item) => acc + item.balance,
            0)).toFixed(2) }}</td>
        </tr> -->
        <!-- <tr v-for="category in category_group.categories" v-bind:key="category.id">
        <td></td>
        <td>{{category.name}}</td>
        <td>{{convertMilliUnitsToCurrencyAmount(category.balance).toFixed(2)}}</td>
      </tr> -->
      </tbody>
      <tr>
        <td>Budget</td>
        <td style="background-color: lightgray">{{ convertAmount(totalChecking) }}</td>
        <td style="background-color: lightgray">{{ convertAmount(totalSavings) }}</td>
        <td></td>
        <td></td>
        <td style="background-color: lightgray">{{ convertAmount(totalRequest) }}</td>
      </tr>
      <tr>
        <td>Accounts</td>
        <td>{{ convertAmount(totalCheckingAccount) }}</td>
        <td style="background-color: lightgray">{{ convertAmount(totalSavingsBudgetAccount) }}</td>
        <td style="background-color: lightgray">{{ convertAmount(totalSavingsTrackingAccount) }}</td>
        <td style="background-color: lightgray">{{ convertAmount(totalSavingsBudgetAccount + totalSavingsTrackingAccount)
        }}
        </td>
        <td>{{ convertAmount(totalCheckingAccount + totalSavingsBudgetAccount + totalSavingsTrackingAccount) }}</td>
      </tr>
      <tr>
        <td>Difference</td>
        <td>{{ convertAmount(totalCheckingAccount - totalChecking) }}</td>
        <td>{{ convertAmount(totalSavingsBudgetAccount - totalSavings) }}</td>
        <td></td>
        <td></td>
        <td></td>
      </tr>
    </table>

    <h4 v-if="totalCheckingAccount - totalChecking < 0">
      Please move {{ convertAmount(totalChecking - totalCheckingAccount) }}
      from savings to checking at the bank to cover all budgeted amounts.
    </h4>
    <h4 v-if="totalChecking - totalCheckingAccount < 0">
      Please move {{ convertAmount(totalCheckingAccount - totalChecking) }}
      from checking to savings at the bank to earn more interest.
    </h4>

    <p>If Savings balance at Affinity = {{ convertAmount(clearedSavingsBudgetAccount + clearedSavingsTrackingAccount) }}
      then both Budget and Tracking YNAB savings accounts reconcile at current amounts.</p>
    <p>If Checking balance at Affinity = {{ convertAmount(clearedCheckingAccount) }} then the YNAB Checking account
      reconciles at the current amount.</p>

    <p>
      Checking accounts have "YSRC" in their note.<br />
      Savings accounts have "YSRS" in their note.<br />
      Category groups above the group called "==Below Is Not Checking==" are checking.<br/>
      Category groups below the group called "==Below is Savings==" are savings.
    </p>
  </div>
</template>

<script>
import {
    calculateReshuffle,
    convertAmount
} from '../../public/reshuffler-calculations.mjs';

export default {
    props: ['category_groups', 'accounts'],

    methods: {
        convertAmount
    },

    computed: {
        results() {
            return calculateReshuffle(
                this.category_groups,
                this.accounts
            );
        },

        totalRequest() {
            return this.results.totalRequest;
        },
        totalChecking() {
            return this.results.totalChecking;
        },
        totalSavings() {
            return this.results.totalSavings;
        },
        totalCheckingAccount() {
            return this.results.totalCheckingAccount;
        },
        totalSavingsBudgetAccount() {
            return this.results.totalSavingsBudgetAccount;
        },
        totalSavingsTrackingAccount() {
            return this.results.totalSavingsTrackingAccount;
        },
        clearedSavingsBudgetAccount() {
            return this.results.clearedSavingsBudgetAccount;
        },
        clearedSavingsTrackingAccount() {
            return this.results.clearedSavingsTrackingAccount;
        },
        clearedCheckingAccount() {
            return this.results.clearedCheckingAccount;
        }
    }
}
</script>
