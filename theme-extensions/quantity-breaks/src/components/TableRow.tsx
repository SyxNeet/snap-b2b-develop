import React from "react";
import type { TableRowProps } from "../types";
import { generateGridTemplateColumns } from "../utils/tableStyleUtils";
import { CartIcon } from "./CartIcon";
// Helper function to get translated text
const getTranslatedText = (section: string, field: string, defaultValue: string): string => {
  try {
    const translationData = (window as any).sb2bGlData?.translationData?.b2b_general_translations;
    const currentLanguage = (window as any).sb2bGlData?.currentLanguage || 'Default';

    if (!translationData || !translationData.translations) {
      return defaultValue;
    }

    const languageData = translationData.translations[currentLanguage] || translationData.translations.Default;
    if (!languageData || !languageData[section] || !Array.isArray(languageData[section])) {
      return defaultValue;
    }

    const sectionData = languageData[section][0]; // Get first item (default structure)
    return sectionData?.[field] || defaultValue;
  } catch (error) {
    console.warn('Error getting translated text:', error);
    return defaultValue;
  }
};

const SpinnerIcon = () => (
  <svg
    className="qb-animate-spin"
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
    width="20"
    height="20"
  >
    <circle
      className="qb-opacity-25"
      cx="12"
      cy="12"
      r="10"
      stroke="currentColor"
      strokeWidth="4"
    ></circle>
    <path
      className="qb-opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
    ></path>
  </svg>
);

/** Extract numeric variant id for Shopify cart/add.js if value is a GID */
function toVariantIdForCart(value: string): string {
  if (/^\d+$/.test(value)) return value;
  const match = value.match(/ProductVariant\/(\d+)/);
  return match ? match[1] : value;
}

const AddToCartButton: React.FC<{
  ariaLabel: string;
  isLoading?: boolean;
  disabled?: boolean;
}> = ({ ariaLabel, isLoading, disabled }) => {
  return (
    <button
      type="submit"
      className="qb-add-to-cart-button"
      aria-label={ariaLabel}
      title={ariaLabel}
      disabled={disabled || isLoading}
    >
      {isLoading ? <SpinnerIcon /> : <CartIcon />}
    </button>
  );
};

/** Clamp value to tier range [min, max]. When max is undefined (from-tier), only enforce min. */
function clampTierQuantity(value: number, min: number, max: number | undefined): number {
  const v = Math.floor(Number(value));
  if (!Number.isFinite(v) || v < min) return min;
  if (max !== undefined && v > max) return max;
  return v;
}

/**
 * Only use AJAX add-to-cart when we can reliably sync the theme UI.
 * Supported: standard OS 2.0 themes with <cart-drawer> or <cart-notification>
 * (e.g. Dawn, Sense, Refresh), or when the merchant forces it.
 * All other themes use normal form submit so we don't break their cart icon or drawer.
 */
function themeSupportsAjaxCart(): boolean {
  const w = window as any;

  if (typeof w.__B2B_FORCE_AJAX_CART__ === "boolean") {
    return w.__B2B_FORCE_AJAX_CART__;
  }

  // Only standard Shopify OS 2.0 cart components we integrate with via renderContents()
  const cartDrawer = document.querySelector("cart-drawer") as any;
  const cartNotification = document.querySelector("cart-notification") as any;
  const el = cartDrawer || cartNotification;

  if (!el) return false;

  // Require a known AJAX API – if not present, we consider the theme unsupported
  if (typeof el.renderContents === "function") return true;
  if (typeof el.getSectionsToRender === "function") return true;

  return false;
}

/** Add to Cart cell: quantity input (within tier range) + icon-only button. Default quantity = max of tier when set quantity to, else min. */
const AddToCartCell: React.FC<{
  variantId: string;
  breakData: { quantityFrom: string; quantityTo?: string };
  isSetQuantityTo: boolean | undefined;
  ariaLabel: string;
  isTableLoading?: boolean;
  setTableLoading?: (loading: boolean) => void;
  maxQuantityLimit?: number;
}> = ({ variantId, breakData, isSetQuantityTo, ariaLabel, isTableLoading, setTableLoading, maxQuantityLimit }) => {
  const min = Math.max(1, parseInt(breakData.quantityFrom, 10) || 1);
  const hasMax = isSetQuantityTo && breakData.quantityTo != null && breakData.quantityTo !== "";
  const maxRaw = hasMax ? parseInt(breakData.quantityTo!, 10) : undefined;
  const max = maxRaw != null && Number.isFinite(maxRaw) ? maxRaw : undefined;
  const defaultQty = max != null ? max : min;

  // Allow string state to support typing intermediate values (e.g. typing "3" then "5" for "35")
  const [quantity, setQuantity] = React.useState<string | number>(defaultQty);
  const [isLoading, setIsLoading] = React.useState(false);

  // Allow typing anything, validation happens on Blur/Submit
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (raw === "") {
      setQuantity("");
      return;
    }
    // Only allow numeric input
    if (/^\d*$/.test(raw)) {
      setQuantity(raw);
    }
  };

  // Clamp on blur (when user leaves the field)
  const handleBlur = () => {
    let num = typeof quantity === 'string' ? parseInt(quantity, 10) : quantity;
    if (!Number.isFinite(num)) {
       num = min;
    }
    const clamped = clampTierQuantity(num as number, min, max);
    setQuantity(clamped);
  };

  const root = (window as any).Shopify?.routes?.root ?? "/";
  const actionUrl = `${root.replace(/\/$/, "")}/cart/add`;

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    const form = e.currentTarget;

    // Prevent double submission if table is already loading
    if (isTableLoading) return;

    // Ensure strict quantity validation before submit
    let currentQty = typeof quantity === 'string' ? parseInt(quantity, 10) : quantity;
    if (!Number.isFinite(currentQty)) currentQty = min;
    
    let finalQty = clampTierQuantity(currentQty as number, min, max);
    
    // Update state to reflect clamped value visually if it changed
    if (finalQty !== currentQty) {
        setQuantity(finalQty);
    }

    // 3. Prevent default submit and use AJAX for ALL themes to ensure discount calculation
    e.preventDefault();
    setIsLoading(true);
    setTableLoading?.(true);

    let forceRedirect = false;
    let currentInCart = 0;

    // Check against global maxQuantityLimit
    if (maxQuantityLimit && maxQuantityLimit > 0) {
      try {
        const cartResponse = await fetch(`${root.replace(/\/$/, "")}/cart.js`);
        const cart = await cartResponse.json();
        const numericVariantId = parseInt(toVariantIdForCart(variantId), 10);
        const itemInCart = cart.items.find((item: any) => item.variant_id === numericVariantId);
        currentInCart = itemInCart ? itemInCart.quantity : 0;

        if (currentInCart + finalQty > maxQuantityLimit) {
          finalQty = Math.max(0, maxQuantityLimit - currentInCart);
          forceRedirect = true;
          // Reflect capped quantity in UI so form/request use the effective quantity
          setQuantity(finalQty);
          
          if (finalQty === 0) {
            // Already reached limit, just redirect to show cart
            window.location.href = `${root.replace(/\/$/, "")}/cart`;
            return;
          }
        }
      } catch (err) {
        console.warn("Failed to check cart quantity", err);
      }
    }

    const formData = new FormData(form);
    // Explicitly set the quantity in FormData
    formData.set("quantity", finalQty.toString());

    // Support for Dawn/Shopify 2.0 Themes (Cart Drawer / Notification)
    const cartDrawer = document.querySelector("cart-drawer");
    const cartNotification = document.querySelector("cart-notification");
    
    // Detect sections to render if available
    let sectionsToRender: string[] = [];
    const activeCartElement = cartDrawer || cartNotification;
    
    if (activeCartElement && (activeCartElement as any).getSectionsToRender && !forceRedirect) {
      sectionsToRender = (activeCartElement as any).getSectionsToRender().map((section: any) => section.id);
    }

    if (sectionsToRender.length > 0) {
      formData.append("sections", sectionsToRender.join(","));
      formData.append("sections_url", window.location.pathname);
    }

    try {
      const response = await fetch(`${actionUrl}.js`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: formData,
      });

      if (response.ok) {
        const item = await response.json();

        // IF THEME DOES NOT SUPPORT AJAX CART UI OR FORCED REDIRECT -> MANUALLY REDIRECT TO CART
        if (!themeSupportsAjaxCart() || forceRedirect) {
          window.location.href = `${root.replace(/\/$/, "")}/cart`;
          return;
        }

        // Update Dawn-like Cart Drawer/Notification
        if (activeCartElement && (activeCartElement as any).renderContents) {
          (activeCartElement as any).renderContents(item);

          if (cartDrawer && cartDrawer.classList.contains("is-empty")) {
            cartDrawer.classList.remove("is-empty");
          }
        }

        // Fetch cart for event payloads
        const cartResponse = await fetch(`${root.replace(/\/$/, "")}/cart.js`);
        const cartData = await cartResponse.json();

        // Dispatch common events
        const eventsToDispatch = [
          "cart:add",
          "cart:refresh",
          "cart:change",
          "cart:update",
          "cart:request",
          "ajaxCart.afterCartLoad",
        ];

        eventsToDispatch.forEach((eventName) => {
          document.dispatchEvent(
            new CustomEvent(eventName, {
              detail: { item, cart: cartData },
              bubbles: true,
            }),
          );
        });

        // Legacy support
        if ((window as any).Shopify?.onItemAdded) {
          (window as any).Shopify.onItemAdded(item);
        }

        setIsLoading(false);
        setTableLoading?.(false);
      } else {
        // Non-200 from /cart/add.js
        window.location.href = `${root.replace(/\/$/, "")}/cart`;
      }
    } catch (error) {
      console.error(error);
      form.submit();
      setIsLoading(false);
      setTableLoading?.(false);
    }
  };

  return (
    <form
      method="post"
      action={actionUrl}
      acceptCharset="UTF-8"
      className="qb-add-to-cart-cell-inner"
      encType="multipart/form-data"
      onSubmit={handleSubmit}
    >
      <input type="hidden" name="form_type" value="product" />
      <input type="hidden" name="utf8" value="✓" />
      <input type="hidden" name="id" value={toVariantIdForCart(variantId)} />
      <input
        type="number"
        name="quantity"
        className="qb-quantity-input"
        min={min}
        max={max ?? undefined}
        value={quantity}
        onChange={handleInputChange}
        onBlur={handleBlur}
        aria-label={ariaLabel.replace("Add to cart", "Quantity")}
        inputMode="numeric"
        disabled={isTableLoading && !isLoading} 
      />
      <AddToCartButton ariaLabel={ariaLabel} isLoading={isLoading} disabled={isTableLoading && !isLoading} />
    </form>
  );
};


const TableRow: React.FC<TableRowProps> = (props) => {
  const {
    break: breakData,
    isHeader = false,
    tableSettings,
    columnConfig,
    setting,
    variantId,
    maxQuantityLimit,
  } = props;

  const formatQuantityRange = (
    min: number,
    max: number | null,
    isSetQuantityTo: boolean | undefined,
  ) => {
    if (!isSetQuantityTo) {
      return `${min}+`;
    }

    if (isSetQuantityTo) return `${min}-${max}`;
  };

  // Default column configuration if not provided
  const defaultColumnConfig = {
    showQuantityRange: true,
    showUnitPrice: true,
    showDiscount: true,
    showDiscountedPrice: false,
    quantityFormat: "full" as const,
    showAddToCart: false,
  };

  const columns = columnConfig || defaultColumnConfig;

  // Generate grid template columns using utility function
  const gridTemplateColumns = generateGridTemplateColumns(
    tableSettings?.tableStyle,
    columns.showAddToCart,
  );

  // Get header alignment class
  const getHeaderAlignmentClass = (align?: string) => {
    switch (align) {
      case "left":
        return "qb-header-align-left";
      case "right":
        return "qb-header-align-right";
      case "center":
      default:
        return "qb-header-align-center";
    }
  };

  const headerAlignmentClass = getHeaderAlignmentClass(
    tableSettings?.headerTextAlign,
  );

  if (isHeader) {
    return (
      <div
        className={`quantity-breaks-header qb-grid qb-items-center ${headerAlignmentClass}`}
        style={{
          display: "grid",
          gridTemplateColumns,
          alignItems: "stretch",
          gap: "0px",
        }}
      >
        {/* Quantity Range Column */}
        {columns.showQuantityRange && (
          <div className="quantity-range-cell quantity-breaks-cell quantity-breaks-cell-header qb-cell-with-border">
            <p>{getTranslatedText('campaignPricing', 'discountRange', 'Discount range')}</p>
          </div>
        )}

        {/* Unit Price Column */}
        {columns.showUnitPrice && (
          <div className="unit-price-cell quantity-breaks-cell quantity-breaks-cell-header qb-cell-with-border">
            <p>{getTranslatedText('campaignPricing', 'unitPrice', 'Unit price')}</p>
          </div>
        )}

        {/* Discount Column */}
        {columns.showDiscount && (
          <div className="discount-cell quantity-breaks-cell quantity-breaks-cell-header qb-cell-with-border">
            <p>{getTranslatedText('campaignPricing', 'discount', 'Discount')}</p>
          </div>
        )}

        {/* Discounted Price Column (if needed for future table styles) */}
        {columns.showDiscountedPrice && (
          <div className="discounted-price-cell quantity-breaks-cell quantity-breaks-cell-header qb-cell-with-border">
            <p>Discounted price</p>
          </div>
        )}

        {/* Add to Cart Column (icon only) */}
        {columns.showAddToCart && (
          <div className="add-to-cart-cell quantity-breaks-cell quantity-breaks-cell-header qb-cell-with-border qb-cell-last">
            <span className="qb-sr-only">
              {getTranslatedText('campaignPricing', 'addToCart', 'Add to cart')}
            </span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className="quantity-breaks-row qb-grid qb-items-center qb-hoverable-row"
      style={{
        display: "grid",
        gridTemplateColumns,
        alignItems: "stretch",
        gap: "0px",
      }}
    >
      {/* Quantity Range Column */}
      {columns.showQuantityRange && (
        <div className="quantity-range-cell quantity-breaks-cell quantity-breaks-cell-content qb-cell-with-border">
          <p>
            {formatQuantityRange(
              Number(breakData.quantityFrom),
              !Number.isNaN(breakData.quantityTo)
                ? Number(breakData.quantityTo)
                : 0,
              setting?.isSetQuantityTo,
            )}
          </p>
        </div>
      )}

      {/* Unit Price Column (iPad: Discount column removed; "Save X%" shown below price via .qb-save-badge) */}
      {columns.showUnitPrice && (
        <div className="unit-price-cell quantity-breaks-cell quantity-breaks-cell-content qb-cell-with-border">
          <p dangerouslySetInnerHTML={{ __html: breakData.unitPrice }} />
          {columns.showDiscount && (
            <span className="qb-save-badge" aria-hidden="true">
              Save <span dangerouslySetInnerHTML={{ __html: breakData.value }} />
            </span>
          )}
        </div>
      )}

      {/* Discount Column */}
      {columns.showDiscount && (
        <div className="discount-cell quantity-breaks-cell quantity-breaks-cell-content qb-cell-with-border">
          <p dangerouslySetInnerHTML={{ __html: breakData.value }} />
        </div>
      )}

      {/* Discounted Price Column (if needed for future table styles) */}
      {columns.showDiscountedPrice && (
        <div className="discounted-price-cell quantity-breaks-cell quantity-breaks-cell-content qb-cell-with-border">
          <p dangerouslySetInnerHTML={{ __html: breakData.unitPrice }} />
        </div>
      )}

      {/* Add to Cart Column: quantity input (within tier range) + icon-only button */}
      {columns.showAddToCart && (
        <div className="add-to-cart-cell quantity-breaks-cell quantity-breaks-cell-content qb-cell-with-border qb-cell-last">
          {variantId ? (
            <AddToCartCell
              variantId={variantId}
              breakData={breakData}
              isSetQuantityTo={setting?.isSetQuantityTo}
              ariaLabel={getTranslatedText('campaignPricing', 'addToCart', 'Add to cart')}
              isTableLoading={props.isTableLoading}
              setTableLoading={props.setTableLoading}
              maxQuantityLimit={maxQuantityLimit}
            />
          ) : (
            <span aria-hidden="true">—</span>
          )}
        </div>
      )}
    </div>
  );
};

export default TableRow;
