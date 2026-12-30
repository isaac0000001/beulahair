# Beulahairs — Verified Implementation Gap Audit

**Audit date:** 30 December 2026  
**Repository:** `isaac0000001/beulahair`  
**Production branch:** `main`  
**Production commit observed:** `a44840d0a777d1097553db0a42a00b388b92b8b4`  
**Purpose:** Compare the live production baseline with `AUTHORITATIVE_PRODUCT_SPEC_2026-12-30.md`.

This is a point-in-time technical audit, not a certification or independent penetration test. “Not found” means the named object or capability was not present in the inspected production source/database at audit time; it does not rule out an external/manual process.

## 1. Production and repository baseline

- Vercel production deployment for `main` at commit `a44840d0a777d1097553db0a42a00b388b92b8b4` was reported READY.
- Project build uses Node 22 and Next.js 15.5.31.
- GitHub reports the `main` branch as not protected. Production changes therefore need stricter release controls and branch protection/rulesets.
- Latest discovery documentation is proposed separately in PR #30; approved botanical palette work is proposed separately in PR #31. Neither is merged by this audit.

## 2. Confirmed gaps against latest discovery

| Area | Verified production baseline | Required next action |
|---|---|---|
| Brand | Existing shared brand stylesheet contains lemon-green/champagne and dark-footer tokens. | Review PR #31 preview; keep #8CC63E, ivory, cream, sage and blush. Preserve current logo. |
| Languages | Shared language hook, header selector and customer preferred-language database constraint support only English and Spanish. | Build and test all seven complete journeys before exposing seven-language selection. |
| Product content | Admin product API/dashboard fields are English and Spanish only. | Add seven-language product content and reviewed AI translation/SEO workflow. |
| Checkout/currency | Checkout displays EUR and has English/Spanish text. | Implement preferred-currency display and complete translations; keep financial records in EUR. |
| Payment | Current checkout posts an order and hands off to WhatsApp. | Preserve this manual-payment model; verify that redirects never mark orders paid and only authorised admins can confirm funds. |
| Stock holds | Production order API deducts stock at order creation. No `stock_reservations` table exists in production database. | Implement transaction-safe 24-hour unpaid reservations, expiry/release, payment confirmation, and cancellation restoration. |
| Shipping | DHL-primary/UPS-fallback code is present in the repository. | Carrier credentials and parcel profiles must be configured before claiming live quotes. |
| Parcel profiles | Database query found 7 active products, 0 with complete weight and dimensions, and 7 missing at least one required measurement. | Record verified package weight, length, width and height for every shippable product/variant. |
| Admin roles | Current schema role constraint is limited to owner/admin/manager. | Implement approved staff roles and least-privilege permissions with owner approvals. |
| Admin MFA | Current production schema has no MFA challenge or recovery-code tables. | Implement and test admin MFA and recovery before launch. |
| CRM/customer data | Customers and orders APIs exist. No `customer_addresses` or `customer_consents` table was found. | Add address book, preference/consent records, customer timeline, and GDPR request workflows. |
| Inventory operations | No `inventory_movements` or `warehouses` table was found. | Add auditable stock movements, barcode/QR, picking/packing, and multi-warehouse-ready model. |
| Returns/disputes | No dedicated `returns` or `delivery_disputes` table was found. | Implement customer requests and admin investigation/resolution records. |
| Auditability | `audit_logs` exists. | Verify coverage for every sensitive change, payment, refund, inventory movement, staff action and customer-data operation. |
| Accessibility/monitoring | Some accessible focus/reduced-motion styling exists; full coverage is not yet proven. | Run route-level keyboard, screen-reader, contrast, performance, monitoring and rollback checks. |

## 3. Production database object check

The following objects were present: `audit_logs`, `payment_transactions`, `payment_webhook_events`, `appointments`, and `discounts`.

The following objects were not found in the production schema at audit time: `stock_reservations`, `admin_mfa_recovery_codes`, `admin_mfa_challenges`, `customer_addresses`, `customer_consents`, `inventory_movements`, `warehouses`, `returns`, and `delivery_disputes`.

The active-products parcel-profile query returned:
- Active products: 7
- Active products with all four parcel measurements: 0
- Active products missing at least one measurement: 7

No schema changes were made during these read-only checks.

## 4. Vercel environment configuration review

Environment-variable names and target environments were inspected without decrypting values. No DHL- or UPS-specific credential variable names were present in the returned configuration at audit time. Carrier integrations therefore remain unverified for live quoting.

The Vercel environment metadata returned `readable-secret` security issue labels for several secret/integration variables. This is a provider-side flag requiring review in the Vercel project settings. This audit did not decrypt, print, or disclose secret values and does not conclude that credentials were compromised. Review access/visibility and rotate any affected credentials if Vercel confirms exposure.

## 5. Open pull-request disposition

Do not merge the existing PR queue wholesale. The current open set contains overlapping or conflicting work:
- PR #29: lemon-green design; conflicts with the approved botanical palette. Reuse only independently verified, non-conflicting performance/navigation changes after review.
- PR #26: unpaid stock reservation work, but its current patch uses a 75-minute hold and contains legacy payment references. The approved requirement is 24 hours and manual WhatsApp payment; reimplement or selectively extract only after review.
- PRs #2, #5, #6 and payment-related parts of other branches: Worldpay/Stripe/PayPal work conflicts with deferred gateway activation. Keep disabled and do not merge payment activation.
- PR #13: includes seven-language navigation/selector work, but selector labels alone do not prove seven-language customer journeys.
- PR #12: bilingual AI SEO work; useful as a starting point, but must be expanded to all seven languages, ground output in supplied product facts, and retain human approval.
- PRs #14–#16: contain potentially useful localisation/security foundations but are stacked/overlapping and need file-by-file review and clean integration.
- Other legacy animation/design PRs must be checked against the approved visual style, accessibility and reduced-motion requirements before reuse.

## 6. Preview and CI observations

- PR #30 documentation quality workflow completed successfully.
- PR #31 botanical stylesheet quality workflow completed successfully.
- The PR #31 Vercel preview build compiled successfully and generated all 21 static pages. At the last status check, Vercel still reported the deployment as BUILDING/finalising, so it is not yet recorded as READY or visually approved.
- The existing PR #29 preview had a READY deployment, but its palette is explicitly rejected by the latest discovery.

## 7. Priority sequence

1. Finish and visually verify the botanical palette preview; retain only approved styles.
2. Reconcile and merge the authoritative specification after review.
3. Fix 24-hour stock reservation, expiry and cancellation/payment state transitions.
4. Configure and measure parcels; test DHL primary and UPS fallback, including manual quote fallback.
5. Build the complete seven-language content model and customer journeys.
6. Expand admin roles, MFA, audit trail, CRM, inventory, returns, consent and finance.
7. Verify backup/restore, monitoring, branch protection, accessibility, SEO, legal/tax content and the independent launch checklist.

## 8. Release rule

No change in this audit authorises direct production edits or a production release. Production approval requires passing automated checks, a READY preview, manual acceptance of customer/admin workflows, no unresolved critical/high findings, verified carrier and legal/tax configuration, and explicit owner approval.
