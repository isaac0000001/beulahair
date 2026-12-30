# Beulahairs — Authoritative Product & Launch Specification

**Status:** Approved discovery baseline  
**Authority:** Latest discovery decisions through question 178, completed 30 December 2026  
**Implementation branch:** `docs/authoritative-discovery-spec-dec-2026`  
**Production branch:** `main` (protected operationally; no direct production edits as part of this specification)

## 1. Authority and conflict resolution

This document is the controlling product specification for Beulahairs. The latest discovery decisions through Q178 supersede any conflicting older requirement, draft pull request, implementation note, roadmap, assumption, or earlier conversation. Preserve older work only where it does not conflict. When a requirement is ambiguous, do not invent a decision: record it as an open decision and ask the owner before implementing an irreversible or customer-facing choice.

This document records approved requirements; it does not claim that every requirement is already implemented. Implementation status must be demonstrated by repository inspection, automated tests, preview verification, and production checks.

## 2. Brand and customer experience

- Primary botanical green: **#8CC63E**.
- Supporting palette: ivory, cream, soft sage, and blush.
- Explicit exclusions: champagne gold, dark-tone theme, and overly yellow/lemon green.
- Visual direction: sophisticated, glamorous, premium, fashion-house-inspired, polished and consistent across every route and customer communication.
- **Do not redesign or replace the existing logo.** Preserve the existing repository logo/brand mark; ask the owner before replacing it if the asset is missing or unusable.
- Use only original or properly licensed imagery, fonts, and creative assets. Secure required model/photographer permissions and consent. No copied competitor assets, unauthorised celebrity likenesses, or false endorsements.
- Premium editorial campaigns, full-width campaign banners, rich product galleries and zoom, collection storytelling, and mobile-first responsive design are in scope.
- Product demonstration videos are **not** required. Customer-submitted review media may be supported with moderation, explicit consent, and privacy controls.
- Performance: responsive on mobile networks, optimised image formats and delivery, no perceptible quality loss, and reduced-motion/accessibility support.

## 3. Catalogue and merchandising

Support wigs, lace-front wigs, closures, frontals, bundles, extensions, clip-ins, ponytails, and related hair products. Product facts must be accurate and supplier-confirmed; never fabricate hair origin, grade, certification, composition, lace, density, length, or other quality claims.

Product records should support:
- Images, detailed descriptions, verified specifications, care guidance, availability, and delivery estimates.
- Variants for length, colour, density, lace type, and cap size, with appropriate variant-level price and stock.
- Customisable wig requests and customer-submitted custom specifications.
- Product collections: New Arrivals, Best Sellers, Luxury Collection, Premium Collection, Everyday Luxury, Bridal Collection, Exclusive VIP Collection, Sale, and Special Offers.
- Side-by-side comparison, wishlist, price-change notifications, and back-in-stock alerts.
- Verified reviews, review invitations after delivery, moderated customer images/videos, and consent records.

Pricing should support accessible luxury, high luxury, and ultra-luxury tiers without making unsupported quality promises.

## 4. Markets, orders, payments, and currencies

- Dispatch origin: Barcelona, Spain, postcode 08042. Spain and Europe are primary markets; serve other international destinations only where service and compliance can be verified.
- Accounting/reporting currency: EUR. Display customer prices in supported preferred currencies using regularly updated exchange rates; financial reporting remains in EUR.
- Online payment gateway integration is **deferred** until the business receives provider approval. Do not activate Stripe, PayPal, Worldpay, or another gateway merely because an old branch contains it.
- Current order payment journey: customer submits order, then is directed to WhatsApp **+34 688 25 98 00** for payment instructions. A WhatsApp redirect or order submission must never mark an order as paid. An authorised admin must record and confirm payment.
- Customer support WhatsApp number: **+34 688 25 98 00**.
- Generate a unique order reference and provide a clear order summary, quantities, delivery address, shipping charge/estimate, payment status, and next steps.
- Hold stock for 24 hours for unpaid orders. Expiry/cancellation must safely release reserved stock. Admin cancellation restores stock only where goods have not been dispatched. All stock changes must be transaction-safe and auditable.
- Customers may cancel before processing, submit return/refund requests through their account, and report missing, damaged, or incorrect items. Admins can create replacement orders and manage evidence, investigation, carrier responses, and resolution.
- Returns/refunds must follow applicable Spanish/EU consumer law, including applicable exceptions for customised goods and sealed hygiene products. Do not promise a blanket return right or publish an unreviewed legal policy.
- VAT/tax calculation is in scope only after the owner verifies legal entity, registration, and tax details. Downloadable invoices/receipts are in scope; do not invent legal name, registered address, tax/VAT number, or invoice details.

## 5. Shipping and fulfilment

- DHL is the primary carrier; UPS is the secondary fallback. Keep the carrier layer extensible for a future carrier.
- Support standard/express services where available and appropriate.
- Obtain live rates only when valid carrier credentials, destination support, and measured parcel data are configured. Carrier quotation is not shipment booking or label generation.
- Product/parcel weights, dimensions, packaging, and dispatch evidence must be maintainable by authorised staff.
- If a carrier quote is unavailable, allow order submission for manual review and quote via WhatsApp; clearly mark shipping/payment as pending confirmation. Do not dispatch until confirmed.
- Do not automatically hard-block checkout solely because a destination is uncertain. Flag it for manual review and verify carrier, tax, customs, and legal constraints before payment/dispatch.
- No free-shipping threshold.
- Show delivery charges, estimates, returns information, and applicable customs/tax information before order submission where known.
- Provide tracking references and customer notifications by email/WhatsApp at supported milestones.
- Provide a delivery-dispute workflow with evidence and investigation history.
- Own team performs physical fulfilment and dispatch. Supplier management/CRM is explicitly out of scope; the owner handles suppliers.

## 6. Languages, accounts, accessibility, and privacy

Seven complete languages are required: **Spanish (default), English, French, German, Italian, Portuguese, and Dutch**. Translation must cover all customer-facing routes and content, product descriptions, checkout, accounts, validation/errors, metadata, SEO/hreflang, email templates, and WhatsApp templates. A language selector without complete translated journeys is not completion. Store customer language preference and use it for communications.

Customer authentication should support email/password and Google/Apple sign-in where properly configured. Support multiple saved delivery addresses and a preferred address. Provide an installable PWA.

Accessibility includes keyboard navigation, screen-reader semantics, readable contrast, accessible forms, and reduced-motion support.

Implement GDPR-aligned cookie/consent management, marketing preferences, and consent records for marketing, cookies, customer communications, and uploaded photos/media. Customers may request access, export, or deletion of personal data; the **admin processes these requests** in accordance with applicable rights and statutory timelines. Lack of self-service tooling must not be treated as permission to deny a valid request.

## 7. Admin, CRM, staff, and operations

The admin user is nontechnical. Routine business operations must be possible through clear, mobile-friendly screens without code or developer intervention.

Admin product management must support phone gallery/camera uploads, multiple images, permitted video uploads, previews, drafts, publish/unpublish, editing, deactivation, and deletion with safeguards.

AI admin assistance is approved for:
- Drafting product descriptions and SEO titles, metadata, keywords, headings, URLs, alt text, and image filenames from supplied product facts.
- Translating approved product content into all seven languages.
- SEO completeness and quality checks.
- Drafting customer replies, complaint responses, and review responses.
- Human review/approval before publication or sending. AI must not invent product facts, certifications, origin, stock, or delivery promises.

Roles and permissions: owner/super admin, general manager, sales/customer service, orders/fulfilment, inventory/product manager, marketing, and finance/reporting. Owner has unrestricted control; other staff receive least-privilege assigned permissions. Owner can deactivate staff immediately. Require secure staff authentication and admin 2FA where supported.

CRM customer history should include orders, preferences, communications, complaints, delivery history, customer value, and reminders. A central support workspace should combine supported website/account/WhatsApp conversations, preserve history, and allow staff collaboration. Complaint workflows need priority, assignment, deadlines, and escalation. Owner approves public responses to negative reviews and exceptional discounts, refunds, price changes, and order adjustments.

Dashboard coverage: customers, orders, payments, products, inventory, shipping, returns, appointments, complaints, discounts, promotions, staff, reports, and analytics. Summary cards include new orders, pending payments, stock alerts, enquiries, and appointments. Owner dashboard includes sales, profit, expenses, performance, profitable products, and exception alerts. Support daily/weekly/monthly/yearly reports and Excel/PDF export.

**Do not build supplier-management/CRM or supplier purchasing workflows.** Inventory receiving and stock movements remain in scope.

Inventory requirements:
- Track every movement: received, sold, reserved, returned, damaged, and adjusted.
- Real-time stock, low-stock alerts, product/variant stock, barcode/QR scanning, picking lists, packing slips, parcel measurements, and dispatch evidence.
- Architecture should be multi-warehouse-ready; Barcelona is the current warehouse.
- Maintain complete audit history for stock changes.

Finance and accountability:
- Record orders, manual payment confirmations, expenses, refunds, shipping costs, balances, and profitability.
- Full financial audit trail and accountability logs for website changes, staff actions, orders, customer records, inventory, and financial transactions.
- Owner alerts for unusual refunds, negative stock, failed shipping quotes, repeated complaints, suspicious activity, and security exceptions.
- No automated daily business-summary messages. Reports are available on the dashboard for manual review.

## 8. Customer engagement and growth

In scope: virtual hair consultations; appointment booking with date/time/staff, confirmation, reminders, cancellation/rescheduling, and customer photo uploads with consent; VIP/loyalty tiers and benefits; gift packaging, personal messages, digital gift cards and recipient gifting; owner-controlled promotions and scheduled campaigns; bundles; affiliates/influencers and referral rewards; consent-compliant abandoned-cart email/WhatsApp recovery; blog and international SEO; analytics and conversion tracking; structured product data where eligible; and a conversational shopping assistant with human escalation.

Promotion defaults: one promo code per order. Combining promotions requires explicit owner permission. No free-shipping threshold. Marketing consent must always be respected.

## 9. Security, reliability, and launch controls

- Secure admin authentication, role-based permissions, 2FA, suspicious login/checkout monitoring, and immediate owner alerts for unauthorised admin access.
- Temporary suspension after repeated failed logins, automated backups, tested restore/recovery, and immediate owner ability to deactivate staff.
- Separate staging/preview from production.
- Automated tests and build checks before release; automatic rollback for serious production failures where configured and tested.
- 24/7 website health monitoring and actionable owner alerts.
- Unified owner control centre for website health, orders, support, inventory, shipping, security, and business performance.
- Independent launch audit before production approval.
- Do not claim a feature is complete without evidence from code, tests, configuration, and a verified preview or production check.

## 10. Explicit exclusions and deferred decisions

- No redesign/replacement of the existing logo.
- No champagne gold or dark-tone visual theme.
- No overly yellow lemon-green palette.
- No product demonstration videos.
- No automated daily business-summary messages.
- No supplier-management module or supplier CRM.
- No online payment gateway until provider approval.
- No automatic checkout hard block solely for uncertain destinations.
- No free-shipping threshold.
- Do not invent business legal/tax identity details, product facts, customer testimonials, or carrier availability.
- Any unresolved discovery item must remain an explicit open decision rather than an implementation assumption.

## 11. Delivery phases and acceptance gates

### Phase A — Baseline and reconciliation
- Maintain this specification as the authority.
- Audit main, open PRs, migrations, environment-variable names (never expose secret values), database schema, routes, and Vercel deployments.
- Classify each existing PR as compatible, superseded, conflicting, or requiring selective extraction.
- Do not merge old PRs wholesale.

### Phase B — Brand and storefront
- Implement the approved palette and fashion-house visual system while preserving the logo.
- Validate every customer route, responsive states, accessible motion, product galleries, and campaign content in preview.

### Phase C — Commerce and shipping
- Validate order submission, WhatsApp handoff, manual payment confirmation, 24-hour stock hold/expiry, cancellation/restoration, DHL/UPS fallback, quote-unavailable manual review, and tracking/dispute states.
- Never enable an unapproved gateway.

### Phase D — Languages, accounts, and privacy
- Verify all seven language journeys end-to-end, authentication, saved addresses, currency display, consent, and admin-handled data requests.

### Phase E — Admin, CRM, inventory, and finance
- Verify nontechnical workflows, role permissions, audit logs, AI human approval, customer support, inventory movement, fulfilment, finance, and owner alerts.

### Phase F — Security, performance, and independent launch audit
- Test backup/restore, monitoring, access controls, accessibility, performance, SEO, legal content, analytics, and rollback.
- Run a documented independent launch checklist.
- Production release requires successful automated checks, preview acceptance, resolved critical/high issues, verified configuration, and explicit owner approval.

## 12. Current repository observations to revalidate during implementation

These are audit leads, not permanent claims:
- The repository is `isaac0000001/beulahair`; production branch is `main`; Node engine is `22.x`.
- The latest known production commit was `a44840d0a777d1097553db0a42a00b388b92b8b4`, containing manual WhatsApp payment handoff and DHL-primary/UPS-fallback work.
- The current open PR list includes legacy Worldpay/Stripe payment work, old lemon-green visual work, and overlapping stock reservation/localisation/security branches. These must be re-audited against this specification before merge.
- A preview deployment for `design/lemon-curtain-fast-wigs-dec-2026` was READY at audit time but its lemon-green palette conflicts with this approved botanical palette; READY does not mean approved for production.
- Carrier credentials, parcel measurements, legal entity/tax details, and full seven-language completeness require fresh verification before launch.

## 13. Definition of done

Beulahairs is launch-ready only when the approved requirements are implemented or explicitly deferred with owner approval; all customer-critical flows pass automated and manual tests; legal and tax content is verified; credentials and measured shipping profiles are configured; seven-language journeys are complete; admin operations are usable without code; backups and rollback are proven; the independent audit has no unresolved critical/high findings; and the exact production deployment is verified healthy after owner-authorised release.
