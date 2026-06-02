# Theme 2: Offer Set - SRS gap analysis and implementation plan

Source SRS: `srs/phase 2/Theme 2_ Offer set.pdf`  
Codebase reviewed: `snap-b2b-develop` on 2026-06-02

## Scope notes

- SRS marks blue-highlighted future areas as not for current phase. `Net Terms` is explicitly marked `<Phase 3>`, so this plan treats it as future/reference only.
- Current app already has separate B2B features: B2B pricing, quantity breaks, order limit, shipping rules, net terms, and storefront/theme extensions.
- Biggest architectural mismatch: SRS wants one central `Offer Set` that owns targeting, priority, lifecycle, and activated components. Current app stores and applies each feature independently.

## High priority gap summary

### P0 - Offer Set architecture is missing

SRS requires:

- Offer Management list for all Offer Sets.
- Each Offer Set has global priority, title, applied customers, applied markets, active dates, status, and activated components.
- If a customer matches multiple Offer Sets, only the highest-priority Offer Set applies.
- Priority is changed by drag and drop in the Offer list; no priority field inside the edit form.

Current app:

- No `OfferSet` model, route, service, or resolver exists.
- Pricing/quantity rules are stored in `SettingB2BPricing`.
- Order limits are stored in `OrderLimit`.
- Shipping rules are stored in `ShippingRule`.
- Net terms are stored in `NetTerm`.
- Each table has its own `priority`, often unique per shop. This does not match one global Offer priority.

Gap:

- Need a new Offer Set aggregate layer and runtime resolver.
- Existing component-level priorities must be rethought. Offer priority should decide the customer/market match first; pricing rule scope priority is only inside the selected Offer.

Reuse from old app:

- Prisma setup and service pattern from `app/services/*.server.ts`.
- Existing feature tables can inform field mapping, but should not remain the primary source of priority/targeting for the new app.
- Existing list-table patterns from `IndexTablePriceList`, `OrderLimitListTable`, and `IndexTableShippingRule`.

### P0 - Unified targeting and priority resolver is missing

SRS requires:

- Apply to customers: all, logged-in, non-logged-in, customer tags, customer segments, specific customers.
- If `All customers`, allow exclude customers.
- Apply to markets with similar include/exclude behavior.
- Offer applies only when both customer targeting and market targeting match.

Current app:

- B2B pricing supports customer type and markets.
- Quantity breaks support customer types including customer segments, but market targeting is not central.
- Order limit supports customer targeting and product targeting, but not markets.
- Shipping rule supports all/logged-in/non-logged-in/specific customers/customer tags, but no customer segments and no markets.
- Customer segment lookup exists through `api.proxy.customer-segment-membership.ts`.

Gap:

- Need one shared `OfferTargetResolver` for BE and storefront.
- Need consistent targeting payloads for all components.
- Need market targeting for order limit and shipping.
- Need segment support for shipping and all Offer components.

Reuse from old app:

- Customer/market enums and selectors from `SettingB2BPricing`.
- Customer segment app-proxy endpoint.
- Market selector from `app/components/PriceSettingB2B/Markets`.
- Customer selector/tag selector shared components under `app/components/common`.

### P1 - Offer Management UI is not present

SRS requires:

- List columns: priority, offer title, applied customers, applied markets, activated components, status.
- Hover tooltip for customer/market selected values.
- Activated components are highlighted and clickable to edit that component.
- Search Offer Sets.
- Sort by title, start date, end date.
- Create, edit, duplicate, delete with confirm flow that allows cancel/deactivate/delete.
- Activate/deactivate Offer Set.

Current app:

- Separate list pages exist for pricing, order limit, and shipping.
- Tables have status filters and actions but not the Offer Set view.
- Search state exists in several list components, but some filtering is incomplete or feature-specific.
- Duplicate exists in component forms, not at Offer Set aggregate level.
- Drag/drop priority reorder is not implemented for these lists.

Gap:

- Build new admin Offer list from scratch using existing table/action patterns.
- Add drag/drop reorder and persist priority normalization.
- Add component status and deep-link behavior.

Reuse from old app:

- Polaris table/filter/action patterns.
- Confirm modal patterns from existing delete flows.
- Duplicate navigation behavior from pricing/order/shipping detail pages.

### P1 - Pricing & Quantity Rules only partially match

SRS requires:

- Rule scopes ordered from broad to narrow:
  `All products -> Product tag & Collection -> Specific product & variant`.
- Specific variant overrides product/tag/collection/default.
- Specific product overrides tag/collection/default.
- Product tag and collection rules have their own drag/drop priority.
- Add rule manually or via CSV/Excel import with flexible column mapping.
- Manual setup supports:
  - object scope: all products, product tags, collections, specific products/variants;
  - base price: Shopify price, compare-at price, cost price;
  - pricing rule: percent off, amount off, new price;
  - quantity rule: general or volume;
  - minimum quantity, maximum quantity, increments.

Current app:

- B2B pricing supports `PRICE_RULE` and `PRICE_LIST`.
- `PRICE_RULE` supports decrease by percentage/amount from Shopify price.
- `PRICE_LIST` supports variant-level new price.
- Product scopes are all products, specific products, specific collections. Product tags are missing.
- Quantity breaks are separate settings using `discountRanges`, but they are not integrated into the SRS pricing rule hierarchy.
- Flexible CSV/XLS import exists for price list campaigns.
- Storefront pricing resolver applies existing B2B/quantity settings by priority, not by the SRS scope hierarchy inside one Offer.

Gap:

- Need a new pricing rule model or payload under Offer Set.
- Need base price support for compare-at and cost. Cost is Admin API-side and cannot be safely resolved purely in theme JavaScript.
- Need product tag scope.
- Need new price rule type with warning when new price exceeds base price.
- Need min/max quantity and increments in the pricing engine.
- Need scope-level override logic and tag/collection sub-priority.

Reuse from old app:

- Product/collection pickers from `PriceSettingB2B`.
- Price list import wizard and chunked validation/import utilities.
- Storefront price calculation API structure from `api.proxy.calculate-b2b-price.ts`.
- Discount Function product-discount path from `extensions/discount-function/src/cart_lines_discounts_generate_run.ts`.
- Quantity break table/rendering logic can be reused after adapting to new Offer rule payloads.

### P1 - Order Limit exists but must be nested under Offer Set

SRS requires:

- Minimum Order Amount.
- Minimum Order Quantity.
- Block checkout and show clear warning when condition is not met.

Current app:

- `OrderLimit` supports min/max quantity/amount, per variant/product/order levels, customer targeting, product targeting, exclude rules, warning style/message.
- Theme extension validates cart/product limits and can block checkout behavior.
- Order limit has its own priority and status.

Gap:

- SRS order limit is simpler and should be configured as an Offer component.
- Need remove/ignore component-level targeting and priority in the new flow, or map it behind the Offer Set.
- Need support Offer-level market/customer match before order limit check.

Reuse from old app:

- `OrderLimit` schema and validation concepts.
- `theme-extensions/b2b-pricing/src/order-limit.ts`.
- `extensions/theme-extension/blocks/order-limit.liquid` and modal assets.
- Existing admin form sections can be simplified.

### P1 - Shipping Rule exists in admin, but checkout/runtime is a major gap

SRS requires:

- Usage limits: total and per-customer.
- Base on quantity, amount, or weight.
- General or volume rule.
- Percent off or amount off shipping discount.
- Tier rules: next tier minimum = previous maximum + 1; tier name and later minimum values locked.

Current app:

- `ShippingRule` supports quantity/amount/weight ranges, percent/amount, total/per-customer usage limits, priority, dates.
- Admin validation checks overlap, but not the exact tier continuity rule from SRS.
- Customer targeting lacks customer segments and markets.
- `api.proxy.shipping-rules.ts` creates a draft order/invoice URL with custom shipping line.
- Shopify Function `cart_delivery_options_discounts_generate_run.ts` currently returns a fixed 100% free delivery discount, not the configured shipping rule.

Gap:

- Need decide target runtime: Shopify Function shipping discount, draft order flow, or both. For an app-new implementation, Shopify Function is the correct primary path if the requirement is real checkout shipping discount.
- Need pass selected Offer/Shipping component data into the discount function.
- Need usage-count increment strategy after order creation.
- Need tier continuity validation.

Reuse from old app:

- Shipping admin form and `ShippingRule` schema as a starting point.
- Range calculation helpers from `api.proxy.shipping-rules.ts`.
- Usage count table `ShippingRuleCustomerUsage`.
- Shipping Discount Function scaffold and tests.

### P2 - Net Terms is future scope

SRS says `Net Terms <Phase 3>`.

Current app:

- Net terms admin, model, app proxy, and theme extension exist.

Gap:

- Do not implement inside current Offer Set phase unless product owner moves it into scope.
- Keep schema extensible with an optional `NET_TERMS` component type for future migration.

Reuse from old app:

- Existing `NetTerm` model/services/routes/theme extension as a future component reference.

## Implementation plan for the new app

### Step 1 - Define Offer Set contract and migration plan

BE:

- Add canonical entities:
  - `OfferSet`: shop, title, priority, status, startDate, endDate, customerTarget, customerExclude, marketTarget, marketExclude, createdAt, updatedAt.
  - `OfferComponent`: offerSetId, type (`PRICING_QUANTITY`, `ORDER_LIMIT`, `SHIPPING`, future `NET_TERMS`), status, config JSON, createdAt, updatedAt.
  - `OfferPricingRule`: if config JSON becomes too large/complex, create a normalized table for pricing rules and tiers.
  - `ShippingRuleUsage`: can reuse/adapt existing usage table.
- Define JSON payload contracts for customer target, market target, pricing rule, quantity tier, order limit, and shipping tier.
- Add indexes for shop/status/priority/date and offerSetId/type.

Admin:

- No UI yet. Create TypeScript types and zod schemas first so forms can be built against stable contracts.

Storefront:

- Define the exact published metafield shape for active Offer Sets.
- Define a lightweight resolver input: customer, market, cart lines, products, collections/tags, total amount, total quantity, total weight.

Reuse from old app:

- Prisma/server structure from `SettingB2BPricing`, `OrderLimit`, `ShippingRule`.
- Existing customer/market enum values, but normalize naming across components.

### Step 2 - Build Offer resolver service

BE:

- Implement `getActiveOfferSets(shop, now)` sorted by priority.
- Implement `matchOfferSet(offer, customer, market)`.
- Implement `resolveOfferForContext()` that returns only the highest-priority matched Offer Set.
- Implement segment matching using Shopify `customerSegmentMembership`.
- Add unit tests for all customer target types, market matching, date/status, exclusions, and tie handling.

Admin:

- Use resolver preview in the Offer edit screen later, but not required in this step.

Storefront:

- Mirror resolver logic in a storefront-safe package or expose app-proxy calculation endpoint.
- Prefer server/app-proxy resolution when customer segments or cost price are involved.

Reuse from old app:

- `api.proxy.customer-segment-membership.ts`.
- `filterActivePricingSettingsUpgrade`, `filterActiveQuantityBreakSettings`, and order-limit customer matching logic as behavior references.

### Step 3 - Build Offer Management list

BE:

- Add Remix route loader/action for `/app/offers`.
- Actions: search/filter/sort, reorder priority, activate, deactivate, duplicate, delete.
- Delete confirm action supports `deactivate` and `delete`.
- Reorder action should persist contiguous priorities and avoid unique conflicts inside a transaction.

Admin:

- Build Offer table columns:
  - draggable priority;
  - offer title;
  - applied customers with count and hover list;
  - applied markets with count and hover list;
  - activated components as clickable badges;
  - status.
- Implement search by title.
- Implement sort by title/start/end.
- Implement duplicate that creates a new inactive or draft copy and navigates into edit. Per SRS, copy all fields except start date.

Storefront:

- None yet.

Reuse from old app:

- Polaris `IndexTable`, `IndexFilters`, bulk actions, modal patterns from existing list components.
- Drag/drop dependency already exists: `@hello-pangea/dnd`.

### Step 4 - Build Offer general settings wizard

BE:

- Add create/update endpoints for Step 1.
- Validate title, status, dates, customer target, market target.
- Enforce: only `All customers` shows exclude customer.
- For segments/tags/specific customers, require selected values and do not show exclude customer.
- Market behavior should match customer behavior.

Admin:

- Build two-step Offer editor:
  - Step 1: General settings.
  - Step 2: Offer configuration.
- Remove priority field from the edit form; priority is list-only.
- Implement SaveBar and leave confirmation.

Storefront:

- None yet.

Reuse from old app:

- Applied Customers UI from `PriceSettingB2B/AppliedCustomers`.
- Markets UI from `PriceSettingB2B/Markets`.
- Customer/product selector components from `app/components/common`.

### Step 5 - Implement Pricing & Quantity Rules

BE:

- Add pricing rule schema:
  - scopeType: `ALL_PRODUCTS`, `PRODUCT_TAGS`, `PRODUCT_COLLECTIONS`, `SPECIFIC_PRODUCTS`, `SPECIFIC_VARIANTS`.
  - scopeValue.
  - scopePriority for tag/collection rules.
  - basePriceType: `SHOPIFY_PRICE`, `SHOPIFY_COMPARE_AT_PRICE`, `SHOPIFY_COST_PRICE`.
  - priceRuleType: `PERCENT_OFF`, `AMOUNT_OFF`, `NEW_PRICE`.
  - quantityMode: `GENERAL`, `VOLUME`.
  - tiers: minQty, maxQty, increment, value.
- Implement pricing resolution:
  - choose selected Offer Set first;
  - inside the Offer, evaluate rules by scope specificity;
  - specific variant wins over product/tag/collection/all;
  - product wins over tag/collection/all;
  - tag/collection uses scopePriority;
  - then calculate by quantity tier.
- Fetch compare-at and cost price server-side when needed.
- Validate percent < 100; amount off less than base; new price numeric and warn if greater than base.

Admin:

- Build Pricing & Quantity rule list grouped by scope.
- Add view all/delete all per scope.
- Add drag/drop for tag/collection priority.
- Build manual add flow: select objects -> setup rule.
- Disable base price field when `NEW_PRICE` is selected.
- Add warning banner for `NEW_PRICE > base price`.

Storefront:

- Update app-proxy price calculation to use Offer resolver and new rule hierarchy.
- Update cart attribute payload so Shopify Function applies final product discounts correctly.
- Update quantity-break display component to read Offer pricing/quantity tiers.

Reuse from old app:

- Product/variant and collection selectors from B2B pricing.
- Quantity tier UI and storefront display from quantity breaks.
- `api.proxy.calculate-b2b-price.ts` structure.
- Product discount Shopify Function.

### Step 6 - Adapt automatic CSV/Excel import

BE:

- Extend import validation to map columns into Offer pricing rules:
  - object identifiers;
  - scope type;
  - base price type;
  - rule type;
  - value;
  - min/max quantity;
  - increments.
- Keep chunk validation/import for large files.
- Support importing into an existing Offer Set and component.

Admin:

- Reuse upload -> map -> review -> import wizard.
- Add mode: create rules under current Offer, not create standalone price campaign.
- Add review table grouped by rule scope.

Storefront:

- None beyond Step 5 resolver.

Reuse from old app:

- `app/routes/app.price.import._index.tsx`.
- `app/components/PriceList/ImportWizard`.
- `app/utils/pricing-import`.
- `/api/admin/validate-pricing-import` and `/api/admin/import-pricing-chunk` patterns.

### Step 7 - Integrate Order Limit component

BE:

- Add `ORDER_LIMIT` Offer component config with fields:
  - minimumOrderAmount;
  - minimumOrderQuantity;
  - warningMessage/style if needed.
- Decide whether to support only SRS minimum checks or keep old max/per-product options hidden for later.
- Publish only the selected Offer's active order-limit component.

Admin:

- Build compact Order Limit section in Step 2.
- Component can be active/inactive independently of Offer status.
- Show component badge on Offer list when configured.

Storefront:

- Update order limit theme logic to read selected Offer component.
- Block checkout if min amount or min quantity fails.
- Keep warning modal/message behavior.

Reuse from old app:

- `OrderLimit` form validation and server helpers.
- `theme-extensions/b2b-pricing/src/order-limit.ts`.
- Existing order-limit block/snippet/assets.

### Step 8 - Integrate Shipping component

BE:

- Add `SHIPPING` Offer component config:
  - usage limits;
  - baseOn quantity/amount/weight;
  - rate mode general/volume;
  - tiers with min/max, discount type, value, unit.
- Implement exact tier validation:
  - next tier minimum = previous maximum + 1;
  - later minimum values are system controlled;
  - percent < 100;
  - amount off less than original shipping fee when fee is known.
- Add usage recording after order placement.

Admin:

- Adapt existing shipping form into Offer Step 2.
- Show one-row general mode and multi-row volume mode.
- Lock tier name and later minimum values.

Storefront:

- Preferred: implement configured shipping discounts in Shopify Function instead of fixed free delivery.
- Alternative fallback: keep draft-order invoice flow only if product explicitly accepts it.
- Ensure selected Offer Set drives shipping calculation.

Reuse from old app:

- `ShippingRule` admin form and schema.
- `api.proxy.shipping-rules.ts` range calculation helpers.
- `ShippingRuleCustomerUsage`.
- `extensions/discount-function/src/cart_delivery_options_discounts_generate_run.ts` as scaffold, but replace fixed free-delivery logic.

### Step 9 - Publish Offer configuration to storefront

BE:

- Replace separate published metafields with a single active Offer Set metafield payload, or publish both old and new during migration.
- Add chunking if payload exceeds Shopify metafield limits.
- Ensure publish happens after create/update/activate/deactivate/reorder/delete.

Admin:

- Add install/health indicators if app embed or function setup is required.

Storefront:

- Update `snap-b2b.liquid` to expose Offer Set payload.
- Update `b2b-pricing` theme script to call the new resolver or consume selected Offer data.
- Update cart attributes for product and shipping discount functions.

Reuse from old app:

- Existing app metafield publishing helpers.
- Existing chunked pricing metafield pattern in `snap-b2b.liquid`.
- App embed script structure.

### Step 10 - Data migration from old app

BE:

- Build migration script to convert old standalone settings into Offer Sets:
  - each active B2B pricing/quantity break can become an Offer with `PRICING_QUANTITY`.
  - each order limit can become an Offer with `ORDER_LIMIT`.
  - each shipping rule can become an Offer with `SHIPPING`.
- Preserve names, dates, status, and priorities as best effort.
- Where old features have different targeting, keep migrated components separate instead of merging incorrectly.

Admin:

- Add migration preview page or internal script output showing records to migrate and warnings.

Storefront:

- Support compatibility mode until migrated data is fully published.

Reuse from old app:

- Existing models and service getters.
- Existing metafields can remain fallback during migration.

### Step 11 - Test and release checklist

BE:

- Unit tests:
  - Offer matching.
  - Priority selection.
  - Customer/market targeting and exclusions.
  - Pricing rule specificity.
  - Quantity tier and increment validation.
  - Shipping range and usage-limit validation.
- Integration tests:
  - create/edit/duplicate/delete Offer.
  - publish metafields after every mutating action.
  - calculate storefront price/cart attributes.
  - Shopify Function product/shipping discount payload.

Admin:

- Verify all forms with empty, duplicate, invalid, scheduled, activated, and deactivated states.
- Verify drag/drop priority persists.
- Verify hover tooltips and component deep links.

Storefront:

- Verify product page, collection/list page, cart page, checkout discount behavior.
- Verify logged-in/non-logged-in/custom tag/customer segment/specific customer cases.
- Verify market-specific cases.
- Verify only the highest-priority matched Offer applies.

Reuse from old app:

- Existing tests under theme extensions and discount function.
- Existing validation code as baseline cases.

## Recommended build order

1. Build Offer Set model, targeting contract, and resolver first. This is the dependency for every SRS requirement.
2. Build Offer Management and General Settings next. It gives admin a usable shell.
3. Implement Pricing & Quantity Rules before Order Limit/Shipping because it has the largest data-model and runtime gap.
4. Integrate Order Limit using existing code after Offer resolver is stable.
5. Integrate Shipping last because checkout/runtime implementation needs a product decision on Shopify Function vs draft-order flow.
6. Keep Net Terms out of this phase unless scope changes.

## Main implementation risks

- Shopify cost price is not available from liquid/theme context; server-side Admin API resolution is required.
- Customer segment matching may require server/app-proxy calls and caching to avoid storefront latency.
- Shipping discount runtime is not production-ready in old app because the function currently returns fixed free delivery.
- Migrating old priorities into one global Offer priority can create conflicts. A preview and normalization strategy are required.
- Combining pricing and quantity logic changes discount behavior; regression tests against existing B2B pricing and quantity-break cases are important.
