# Lead magnet and enquiry form contract

The website uses two conversion tiers plus an email-only newsletter form. New forms should reuse the relevant include rather than introduce page-specific field names.

## Submission method

Forms are native HTML owned and styled by this site. `_includes/forms/hubspot-content.html` renders the fields, `assets/css/forms.css` styles them, and `assets/js/hubspot-forms.js` sends submissions to HubSpot's unauthenticated Forms API:

`POST https://api.hsforms.com/submissions/v3/integration/submit/9456893/{formId}`

Do not reintroduce `js.hsforms.net`, `hbspt.forms.create`, an API key, or a private-app token. The browser submission contains the HubSpot field internal names, page context, and the `hubspotutk` cookie when available. HubSpot remains responsible for contact storage, workflows, notifications, and delivery emails.

## Tier 1: HubSpot content forms

Every lead magnet form in HubSpot must contain these required contact properties:

- `firstname` — First Name
- `lastname` — Last Name
- `email` — Work Email
- `company` — Company Name

Each form must also contain a hidden single-line text property with the internal name `lead_source_detail`. The website's `forms/hubspot-content.html` include submits this property with an asset- and placement-specific value. Do not add telephone, company size, or qualification dropdowns to Tier 1 forms.

Current HubSpot form mapping:

| Asset | HubSpot form ID | Website source detail |
|---|---|---|
| ERP Implementation Guide | `4a432a7b-16c2-4734-8a20-3c2b4af74246` | `Downloaded: ERP Implementation Guide` plus placement suffixes |
| ERP Manufacturing Workflow | `62895e64-92ee-49af-9cf0-8a491fc47e1f` | `Downloaded: ERP Manufacturing Workflow` |
| Spreadsheet Readiness Checklist | `f80f4546-168f-478a-83e3-d8515921d53a` | `spreadsheet-readiness-checklist` |
| 5 Signs Your ERP Is Failing You | `35b77591-64ce-417f-9ce9-2c0e5af30419` | `erp-failing-signs-checklist` |

Configure HubSpot delivery and nurture workflows to branch on `lead_source_detail`. HubSpot rejects unknown fields, so this property and every other submitted property must be included in the corresponding published HubSpot form with exactly the internal names listed here.

All Tier 1 forms redirect to `/lead-magnet-success/`, which tells visitors to expect the requested resource by email shortly.

## Tier 2: demo and strategy enquiries

The HubSpot forms must use these property-aligned fields:

- `firstname` — required
- `lastname` — required
- `email` — required
- `company` — required
- `phone` — optional unless Telephone is the selected contact method
- `preferred_contact_method` — required, Email or Telephone
- `message` — optional
- `company_size` — optional
- `lead_source_detail` — hidden placement value

Current Tier 2 HubSpot form mapping:

| Conversion | HubSpot form ID | Website source detail |
|---|---|---|
| Request Demo | `072de23b-0398-4bb2-85b6-c88115fe276b` | Placement-specific demo source |
| ERP Strategy Call | `efc11f49-51aa-4312-bbef-4945ae45aeae` | `Book an ERP Strategy Call` |

Both forms are rendered through `_includes/forms/hubspot-content.html` and submitted through the API. Keep their HubSpot field definitions aligned with the schema above and include the hidden `lead_source_detail` property. The `company_size` option values and `preferred_contact_method` values in HubSpot must match the values rendered by the include.

The website requires a country on demo requests. The dropdown uses the ISO 3166-1 list in `_data/demo_countries.yml`. The selected name appears on the first line of the published HubSpot demo form’s comments field (`what_would_you_like_to_see__other_comments`), followed by any comments the visitor entered.

Request Demo forms redirect to `/success/`. ERP Strategy Call forms redirect to `/strategy-call-success/`. Newsletter forms show a website-controlled inline completion message after HubSpot accepts the submission.

## ERP Assessment

The custom assessment at `/erp-assessment/` uses dedicated form `7bc569f0-a87b-487d-aca2-9adf7988bac4` in portal `9456893` (region `na1`). Website-required contact fields: `firstname`, `lastname`, `email`, `company`. Hidden on the website: multiline `message` (the report and labelled answers). These five fields match the public published form definition verified on 2026-09-07. This form does not contain `preferred_contact_method` or `lead_source_detail`: the dedicated form identifies the source and the message includes source and email preference. Do not submit unknown properties to it.

Submission goes through the same Forms API handler; do not install the iframe embed. Acceptance unlocks the printable report on the same page. GA4 uses the `erp_assessment` event. See `docs/erp-assessment.md` for details.

## Newsletter

The newsletter form uses form ID `63ddf8b0-3b4f-49a7-8ed2-d457c2f07ace` and submits `email` plus the hidden `lead_source_detail` placement value. It is not a lead-magnet gate and does not affect the ungated demo video.

## Attribution and Google Ads

With analytics consent, the latest tagged visit in the tab supplies UTM parameters for the HubSpot submission page URL (`context.pageUri`). With additional ad measurement consent, it also carries gclid, gbraid, wbraid, msclkid and fbclid. This does not populate separate contact properties. The customer survey is excluded. Placement fields stay unchanged for delivery workflows.

Successful submissions with analytics consent send one GA4 event per form type. The previous shared `generate_lead` key event no longer receives these submissions. Mark `demo_request` and `strategy_call` as key events in GA4. Link Google Ads, enable auto-tagging and import those two events as separate conversion actions. Check each action with a consented test enquiry before using it for bidding. Avoid duplicate direct Ads tags for the same actions.

Keep `newsletter_signup`, `implementation_guide`, `manufacturing_workflow`, `spreadsheet_readiness_checklist`, `erp_warning_signs` and `erp_assessment` separate from sales enquiries.

## TenX development override

The development config sets cmo_forms_url to the authenticated AI CMO route. Sign into AI CMO in the same browser first. Every development form uses this route exclusively, including the anonymous survey. No submission falls back to HubSpot. Production retains the HubSpot contract above.

For resource requests the browser downloads the same PDF version queued for email. The mapping in `_data/form_downloads.yml` supplies the fallback download when CMO has no PDF version. Other successful submissions unlock the assessment or continue the enquiry confirmation flow. The manufacturing workflow and two checklist PDFs are new drafts for review. The implementation guide is the existing site PDF. Check all four before production rollout.

The checkbox text must match NOTICE in the CMO application. It is required for newsletter sign-ups and optional for other contact forms. Cookie choices govern attribution only. TenX sends live sales alerts and requested files. Explicit marketing opt-ins can also export to the configured HubSpot list. Use isolated tests with mocked delivery services for sample enquiries. See the CMO project's `docs/website-forms.md` for contact history and export settings.
