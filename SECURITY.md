# Security Policy

Only the latest `main` and the production deployment receive fixes.

## Reporting

Report privately through [GitHub's security advisory form](https://github.com/YoyoJesus/CertSmith/security/advisories/new), not a public issue. Include the impact, reproduction steps, and affected files. Use synthetic data only.

Expect an acknowledgment within seven days. Please allow time for a fix before disclosing publicly.

## Boundaries

- CertSmith is a static app with no server routes. Certificates compile in the browser.
- Uploaded CSV files and logos are untrusted. They must pass size and format checks and never leave the browser.
- Text from the form or a CSV reaches Typst only as escaped string literals.
- Browser storage is convenience storage, not a vault.
