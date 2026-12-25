# Fraction website redesign

The development branch is `redesign/product-led`. The development homepage uses the approved third concept at the root URL. The seven original previews remain outside the sitemap. The production branch stays separate until launch.

## Site map

| Entry | Main destinations | Visitor outcome |
| --- | --- | --- |
| Home | Order walkthrough, workflow screens, questions, customer evidence, rush order, pricing | Understand the manufacturing workflow and try a real decision |
| Product | Sales, planning, production, delivery, feature directory | See product screens, follow a job, explore a connected feature |
| Customers | Cambridge Rapid, Trinity Precision Engineering, Oiltech Bearings, four industry routes | Find a business with comparable work |
| Pricing | Monthly prices per user, currencies, visible feature lists, training and support | Compare plans and check what is included |
| Resources | Video, manufacturing workflow, implementation guide, assessment, comparison hub, searchable blog | Evaluate the product without arranging a meeting first |
| Log in and Book a demo | Application and existing HubSpot demo form | Sign in or request a walkthrough |
| Footer | Product, customers, resources, company, regional pricing, policies | Find secondary links without extending the main navigation |

## Search and content inventory

Before migration there were 329 generated directory pages. This includes 199 articles, one archive, 35 redirects, seven concepts, four customer pages, two landing pages and 81 other pages. The original XML sitemap had 271 entries. Preserve all of them and add electronics assembly and security and hosting.

The supplied six-month Search Console pages export contains 843 clicks in its listed rows. The manufacturing workflow had 31 clicks, the simple demo video 25, pricing 17 and mobile ERP 11. Keep those routes and check their performance after launch. The BOM page had 25,686 impressions and nine clicks. Review its query mix and click-through rate after the new copy has been indexed. Search data alone cannot establish the route to a booked demo.

Blog URLs accounted for 101 clicks across 41 URLs with clicks. The export only lists 168 blog URLs. Review missing or low-click articles for current accuracy, useful links and referral or conversion value before consolidating. Keep release history dated. Review overlapping comparisons and MRP guides in groups. Record a relevant replacement before redirecting any page.

## Feature pages to revisit

- Inventory management should cover picking, location and bin codes, and how to compare reserved and picked quantities.
- Plan a dedicated customer price lists page covering bulk updates, quantity breaks and scheduled price changes. Sales Orders currently hosts the price list section linked from Pricing.

## Demonstration queue

The homepage, scheduling and BOM have working local simulations. Other examples live in `_data/product_copy.yml`. The static sequences serve as useful content until each simulation replaces the example section. Keep one primary action at a time and allow reset after the result.

| Page | Proposed interaction |
| --- | --- |
| Sales orders | Select DF–1042, enter 24 units, update from the BOM price list, preview the quote, simulate email. Show “BOM Price” beside the sourced number. |
| Works orders | Confirm quantity, inspect the route, release the job, check the operation list. |
| MRP and purchasing | Compare 24 required with 18 available, check incoming orders, order six, receive a partial delivery. |
| Shop floor | Find the next operation, start the job, record output, see the office progress screen change. |
| Inspection and quality | Read the tolerance, enter a measurement, raise a non-conformance, follow corrective action. |
| Traceability | Start with a supplier batch and trace receipts, affected jobs and shipments. |
| Dispatch and invoicing | Dispatch ten of 24, keep the balance open, invoice only ten, preview the handoff to accounts. |
| Bar stock | Fit two cuts, allow for kerf, retain the offcut and check its heat number. |
| Attendance | Approve a half-day, show lost capacity, review affected jobs. |

Supporting features can use screenshots or walkthrough videos. Industry pages should reuse relevant examples. Customer quotations, legal text and reference articles should not be turned into simulations.

## Before launch

- Review retained detailed articles, individual comparison pages, assessments, campaign pages and policy content separately. The shared frame changes presentation without rewriting the retained articles.
- Confirm customer excerpts, product terminology, plan inclusions, pricing and service terms with the business. Replace factory imagery when the new photography is available.
- Verify HubSpot deliveries and analytics with authorised test submissions. Local checks should avoid sending customer data.
- Compare the built sitemap, redirect destinations, metadata and key landing URLs against the previous release. Run the existing assessment tests and the built-site checks. Test mobile navigation, gallery controls, preference changes, keyboard operation and the full demo path.
