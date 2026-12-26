# Cloudflare Pages + DNS handoff

## Target

- Production hostname: `vendorpulse.ninjaops.win`
- Git repository: https://github.com/gucci-strollers-2024-baller-4life/vendorpulse.ninjaops.win
- Production branch: `main`
- Suggested Pages project name: `vendorpulse`
- Framework: Vite + React + TypeScript
- Build command: `npm install && npm run build`
- Build output directory: `dist`

## Step 1 — Connect Cloudflare Pages

From **Cloudflare Dashboard → Workers & Pages**:

1. Create a Pages project by importing this GitHub repository, or select the existing VendorPulse Pages project if one is already present.
2. Set production branch to `main`.
3. Set build command to `npm install && npm run build`.
4. Set output directory to `dist`.
5. Start a production deployment and wait for it to finish successfully.
6. Record the exact generated `<project>.pages.dev` hostname.

Do not use the repository root as the build output directory. This Vite app publishes the generated `dist` folder.

## Step 2 — Attach the custom domain

In the Pages project, select **Custom domains → Set up a custom domain** and add exactly:

`vendorpulse.ninjaops.win`

Complete the Cloudflare activation flow. When the zone is managed by the same Cloudflare account, the dashboard flow can create the DNS CNAME after confirmation.

If DNS is managed elsewhere, add the following at the authoritative DNS provider after associating the custom domain with Pages:

| Type | Name | Target |
|---|---|---|
| CNAME | `vendorpulse` | `<exact-project-name>.pages.dev` |

Use the hostname Cloudflare actually assigned; do not guess the target. Do not rely on a manually created CNAME alone: Cloudflare requires the hostname to be attached to the Pages project as well.

## Step 3 — DNS safety boundary

- Change only `vendorpulse.ninjaops.win`.
- Preserve the `ninjaops.win` apex records and nameservers.
- Do not change mail records (MX, SPF, DKIM, DMARC), unrelated subdomains, or other production services.
- Inspect an existing `vendorpulse` DNS record before changing it. Record its current value and proxy state so rollback is possible.
- Never put Cloudflare API tokens in Git, browser bundles, or logs. Rotate any token shared in a prior chat and use a fresh, narrowly scoped token via provider secrets or the Cloudflare dashboard.

## Step 4 — Validate

1. Cloudflare Pages shows a successful production deployment.
2. Pages custom-domain status for `vendorpulse.ninjaops.win` is Active.
3. Public DNS resolves the hostname to the Pages target.
4. HTTPS responds successfully with a valid certificate.
5. The app renders at `https://vendorpulse.ninjaops.win`.
6. The existing apex website remains unchanged.

Report the Pages project name, actual `pages.dev` hostname, CNAME target, DNS proxy state, deployment URL, custom-domain status, and HTTPS test result to the coordinating agent.

## Coordination status

- The repository and `main` branch are accessible.
- GitHub Actions CI passed on commit `e2153a0b1b46ee72083b6aa7f4fb7fb56d48ba48`; later app changes have their own in-progress CI runs, so check Actions again before the production deploy.
- A public DNS lookup from the coordinating ChatGPT session did not resolve `vendorpulse.ninjaops.win` at the last check.
- This session has no connected Cloudflare account/DNS mutation tool, so it has not created a Pages project, domain binding, or DNS record.

The Cloudflare-connected operator should complete Steps 1–4 without modifying the apex zone records.
