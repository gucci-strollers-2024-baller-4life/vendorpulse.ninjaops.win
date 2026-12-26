# Security Policy

## Current status
VendorPulse is an early frontend prototype. It does not yet implement production authentication, server-side authorization, database access, or live collectors. Do not enter confidential, regulated, or sensitive business information.

## Reporting
Do not disclose vulnerabilities in public issues. Contact the repository maintainers privately through GitHub's security reporting feature, including reproduction steps and impact.

## Deployment requirements
Before production use: enforce MFA and server-side authorization, protect secrets in provider-managed secret storage, validate inputs on the server, rate-limit APIs, audit privileged actions, patch dependencies, and test backup/restore and incident response procedures.
