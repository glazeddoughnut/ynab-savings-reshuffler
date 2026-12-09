
# YNAB Personal Tools

Personal financial tools built using the YNAB API.

## Applications

### YNAB Savings Reshuffler

https://ynab.erinpotter.com/

Compares YNAB category balances with checking and savings
account balances to recommend transfers between bank accounts.

Features:

- Read-only YNAB OAuth authorization
- Automatic default plan selection
- Checking and savings balance calculations
- Recommended bank transfers
- Cleared balance reconciliation

The application does not initiate transfers or modify YNAB data.

### Where Did the Savings Go?

https://ynab.erinpotter.com/savings.html

Displays monthly savings balance changes and expenses.

Data is retrieved through a separately deployed .NET Azure
Function application.

## Technology

- HTML, CSS, and vanilla JavaScript
- Native JavaScript modules
- Fetch API
- GitHub Pages
- GitHub Actions
- Node.js built-in test runner

No npm dependencies or frontend build process are required.

## Local Development

Open the repository in Visual Studio Code and install the
Live Server extension.

Serve the public directory at:

http://localhost:8080/

## YNAB OAuth Configuration

Enable default plan selection in the YNAB Developer Settings.

Register the following redirect URIs:

- https://ynab.erinpotter.com/
- http://localhost:8080/

The Reshuffler determines its redirect URI from the current
page URL.

Never include client secrets or personal access tokens
in repository files.

## Unit Tests

Run all calculation tests from the repository root:

```sh
npm test
```

Tests use synthetic data and do not require access to YNAB.

## Deployment

GitHub Actions runs the unit tests before publishing the
public directory to the gh-pages branch.

Pull requests run tests without deploying.

Successful pushes to main deploy to the production website.

## Attribution and License

Originally based on the YNAB API Starter Kit:

https://github.com/ynab/ynab-api-starter-kit

Modified to implement personal YNAB tools and remove
the Vue and webpack dependencies.

Copyright (c) 2019 You Need A Budget, LLC.

Copyright (c) 2022 Jérémie Lumbroso.

Licensed under the Apache-2.0 license.
See LICENSE.md for details.
