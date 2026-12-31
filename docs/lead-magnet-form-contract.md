# Website form delivery

Production posts directly to https://tenx.fraction.app/fraction-forms/api/website/forms.
TenX development uses the signed-in /markt/api/website/forms route. Both use the Fraction ERP
CMO workspace. The historical form IDs identify conversions in JavaScript and analytics.
Never submit directly to HubSpot or retry failed requests there.

CMO validates submissions, matches contacts by normalised email, records activity and queues
one sales alert per distinct identified submission. Anonymous survey answers stay anonymous.
A retry of the same request reuses the submission UUID. Only a 202 acceptance with accepted
set to true should unlock the success flow. The CMO worker delivers email asynchronously.

CMO checks explicit permission against the exact notice in the marketing checkbox.
Newsletter signup requires it. Other enquiries and downloads work without it.
Only permitted contact details are eligible for HubSpot export. CMO keeps messages,
assessment answers and page attribution. Analytics and ad choices are independent.

## Downloads

The browser downloads the PDF version that CMO queues for email. The public route
rejects a missing resource version. Keep all four resources configured under Contacts →
Lead magnets. The authenticated development route also supports a static fallback.

| Asset | Form ID | Website source detail |
|---|---|---|
| ERP Implementation Guide | `4a432a7b-16c2-4734-8a20-3c2b4af74246` | `Downloaded: ERP Implementation Guide` plus placement suffixes |
| ERP Manufacturing Workflow | `62895e64-92ee-49af-9cf0-8a491fc47e1f` | `Downloaded: ERP Manufacturing Workflow` |
| Spreadsheet Readiness Checklist | `f80f4546-168f-478a-83e3-d8515921d53a` | `spreadsheet-readiness-checklist` |
| 5 Signs Your ERP Is Failing You | `35b77591-64ce-417f-9ce9-2c0e5af30419` | `erp-failing-signs-checklist` |

| Conversion | Form ID | Website source detail |
|---|---|---|
| Request Demo | `072de23b-0398-4bb2-85b6-c88115fe276b` | Placement-specific demo source |
| ERP Strategy Call | `efc11f49-51aa-4312-bbef-4945ae45aeae` | `Book an ERP Strategy Call` |

## Deployment

The public process uses the local markt-app image. Rebuild it when the CMO validation
or delivery contract changes. Use a dedicated fraction_intake login with the grants in
intake/grants.sql. Set DATABASE_URL in ~/.config/fraction-intake.env (mode 0600) for
the Fraction database on markt-db. Keep SMTP and HubSpot credentials in the worker.

Run `docker compose -p fraction-forms -f docs/intake/compose.yml up -d --build`.
The TenX Nginx HTTPS server uses intake/nginx.conf and the HTTP context defines
`limit_req_zone $binary_remote_addr zone=fraction_forms:2m rate=20r/m;`.
Validate Nginx before reloading. The public app only serves form submissions and
versioned PDFs. Keep the dashboard and contact APIs private.

Run intake/check.py inside the intake image with the checks directory mounted
read-only and PYTHONPATH=/app. Use host networking and set TEST_PORT to a disposable
loopback PostgreSQL instance with an empty forms_test database and local trust auth.
The check uses simulated SMTP and HubSpot delivery. Both website environments send
real notifications, so avoid synthetic enquiries there.

## Attribution and Google Ads

With analytics consent, the latest tagged visit in the tab supplies UTM parameters for the CMO submission page URL (`page`). With additional ad measurement consent, it also carries gclid, gbraid, wbraid, msclkid and fbclid. This does not populate separate contact properties. The customer survey is excluded. Placement fields stay unchanged for delivery workflows.

Successful submissions with analytics consent send one GA4 event per form type. The previous shared `generate_lead` key event no longer receives these submissions. Mark `demo_request` and `strategy_call` as key events in GA4. Link Google Ads, enable auto-tagging and import those two events as separate conversion actions. Check each action with a consented test enquiry before using it for bidding. Avoid duplicate direct Ads tags for the same actions.

Keep `newsletter_signup`, `implementation_guide`, `manufacturing_workflow`, `spreadsheet_readiness_checklist`, `erp_warning_signs` and `erp_assessment` separate from sales enquiries.
