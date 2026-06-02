import type { TableSettings } from "../types";

/**
 * Default table settings fallback values - matching admin preview defaults
 */
export const defaultTableSettings: TableSettings = {
  tableStyle: "full-range-discounts",
  headerBackgroundColor: "#F6F6F7", // Match admin default
  headerTextColor: "#000000", // Match admin default
  headerTextAlign: "center",
  headerTextSize: 16,
  tableBackgroundColor: "#FFFFFF", // Match admin default
  tableTextColor: "#303030",
  tableHoverBackgroundColor: "#f5f5f5",
  tableHoverTextColor: "#303030",
  borderRadius: 0,
  borderWidth: 1,
  borderColor: "#E1E3E5", // Match admin default
  borderStyle: "solid",
};

/**
 * Generate CSS custom properties object from table settings
 */
export function generateTableCSSProperties(tableSettings?: TableSettings): Record<string, string> {
  const settings = { ...defaultTableSettings, ...tableSettings };
  
  return {
    "--qb-header-bg-color": settings.headerBackgroundColor,
    "--qb-header-text-color": settings.headerTextColor,
    "--qb-header-text-align": settings.headerTextAlign,
    "--qb-header-text-size": `${settings.headerTextSize}px`,
    "--qb-table-bg-color": settings.tableBackgroundColor,
    "--qb-table-text-color": settings.tableTextColor,
    "--qb-table-hover-bg-color": settings.tableHoverBackgroundColor,
    "--qb-table-hover-text-color": settings.tableHoverTextColor,
    "--qb-border-radius": `${settings.borderRadius}px`,
    "--qb-border-width": `${settings.borderWidth}px`,
    "--qb-border-color": settings.borderColor,
    "--qb-border-style": settings.borderStyle,
  };
}

/**
 * Generate inline styles for table container
 */
export function generateTableContainerStyles(tableSettings?: TableSettings): React.CSSProperties {
  const settings = { ...defaultTableSettings, ...tableSettings };
  
  return {
    "--qb-header-bg-color": settings.headerBackgroundColor,
    "--qb-header-text-color": settings.headerTextColor,
    "--qb-header-text-align": settings.headerTextAlign,
    "--qb-header-text-size": `${settings.headerTextSize}px`,
    "--qb-table-bg-color": settings.tableBackgroundColor,
    "--qb-table-text-color": settings.tableTextColor,
    "--qb-table-hover-bg-color": settings.tableHoverBackgroundColor,
    "--qb-table-hover-text-color": settings.tableHoverTextColor,
    "--qb-border-radius": `${settings.borderRadius}px`,
    "--qb-border-width": `${settings.borderWidth}px`,
    "--qb-border-color": settings.borderColor,
    "--qb-border-style": settings.borderStyle,
  } as React.CSSProperties;
}

/**
 * Get table style class based on tableStyle setting.
 * Add to Cart column is controlled by showAddToCart checkbox, not table style.
 */
export function getTableStyleClass(
  tableStyle?: string,
  showAddToCart?: boolean,
): string {
  const style = tableStyle || defaultTableSettings.tableStyle;

  const baseClass =
    style === "full-range-discounts"
      ? "qb-table-style-full-range-discounts"
      : style === "full-range-discount-prices"
        ? "qb-table-style-full-range-discount-prices"
        : style === "from-discounts"
          ? "qb-table-style-from-discounts"
          : style === "from-discount-prices"
            ? "qb-table-style-from-discount-prices"
            : style === "from-discounts-discounted-prices"
              ? "qb-table-style-from-discounts-discounted-prices"
              : style === "full-range-discounts-discount-prices"
                ? "qb-table-style-full-range-discounts-discount-prices"
                : "qb-table-style-full-range-discounts";

  return showAddToCart ? `${baseClass} qb-table-style-has-cart` : baseClass;
}

/**
 * Check if border should be displayed based on settings
 */
export function shouldShowBorder(tableSettings?: TableSettings): boolean {
  const settings = { ...defaultTableSettings, ...tableSettings };
  return settings.borderStyle !== "none" && settings.borderWidth > 0;
}

/**
 * Generate border CSS string
 */
export function generateBorderCSS(tableSettings?: TableSettings): string {
  const settings = { ...defaultTableSettings, ...tableSettings };
  
  if (!shouldShowBorder(settings)) {
    return "none";
  }
  
  return `${settings.borderWidth}px ${settings.borderStyle} ${settings.borderColor}`;
}

/**
 * Validate and sanitize color values
 */
export function sanitizeColor(color: string): string {
  // Basic hex color validation
  if (/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(color)) {
    return color;
  }
  
  // Basic rgb/rgba validation
  if (/^rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*(?:,\s*[\d.]+\s*)?\)$/.test(color)) {
    return color;
  }
  
  // Basic color name validation (basic colors)
  const validColors = [
    "black", "white", "red", "green", "blue", "yellow", "orange", "purple",
    "gray", "grey", "transparent"
  ];
  
  if (validColors.includes(color.toLowerCase())) {
    return color;
  }
  
  // Default fallback
  return "#000000";
}

/**
 * Apply sanitization to all color values in table settings
 */
export function sanitizeTableSettings(tableSettings: TableSettings): TableSettings {
  return {
    ...tableSettings,
    headerBackgroundColor: sanitizeColor(tableSettings.headerBackgroundColor),
    headerTextColor: sanitizeColor(tableSettings.headerTextColor),
    tableBackgroundColor: sanitizeColor(tableSettings.tableBackgroundColor),
    tableTextColor: sanitizeColor(tableSettings.tableTextColor),
    tableHoverBackgroundColor: sanitizeColor(tableSettings.tableHoverBackgroundColor),
    tableHoverTextColor: sanitizeColor(tableSettings.tableHoverTextColor),
    borderColor: sanitizeColor(tableSettings.borderColor),
  };
}

/**
 * Get column configuration based on table style.
 * showAddToCart is controlled by the Add to Cart checkbox in admin, not table style.
 */
export function getTableColumns(
  tableStyle?: string,
  showAddToCart?: boolean,
): {
  showQuantityRange: boolean;
  showUnitPrice: boolean;
  showDiscount: boolean;
  showDiscountedPrice: boolean;
  quantityFormat: "full" | "from";
  showAddToCart?: boolean;
} {
  const style = tableStyle || defaultTableSettings.tableStyle;

  const baseConfig = ((): {
    showQuantityRange: boolean;
    showUnitPrice: boolean;
    showDiscount: boolean;
    showDiscountedPrice: boolean;
    quantityFormat: "full" | "from";
  } => {
    switch (style) {
      case "full-range-discounts":
        return {
          showQuantityRange: true,
          showUnitPrice: false,
          showDiscount: true,
          showDiscountedPrice: false,
          quantityFormat: "full",
        };
      case "full-range-discount-prices":
        return {
          showQuantityRange: true,
          showUnitPrice: true,
          showDiscount: false,
          showDiscountedPrice: false,
          quantityFormat: "full",
        };
      case "from-discounts":
        return {
          showQuantityRange: true,
          showUnitPrice: false,
          showDiscount: true,
          showDiscountedPrice: false,
          quantityFormat: "from",
        };
      case "from-discount-prices":
        return {
          showQuantityRange: true,
          showUnitPrice: true,
          showDiscount: false,
          showDiscountedPrice: false,
          quantityFormat: "from",
        };
      case "from-discounts-discounted-prices":
        return {
          showQuantityRange: true,
          showUnitPrice: true,
          showDiscount: true,
          showDiscountedPrice: false,
          quantityFormat: "from",
        };
      case "full-range-discounts-discount-prices":
        return {
          showQuantityRange: true,
          showUnitPrice: true,
          showDiscount: true,
          showDiscountedPrice: false,
          quantityFormat: "full",
        };
      default:
        return {
          showQuantityRange: true,
          showUnitPrice: false,
          showDiscount: true,
          showDiscountedPrice: false,
          quantityFormat: "full",
        };
    }
  })();

  return {
    ...baseConfig,
    showAddToCart: showAddToCart ? true : undefined,
  };
}

/**
 * Calculate the number of visible columns for grid layout
 */
export function getVisibleColumnCount(
  tableStyle?: string,
  showAddToCart?: boolean,
): number {
  const columns = getTableColumns(tableStyle, showAddToCart);

  const baseCount = [
    columns.showQuantityRange,
    columns.showUnitPrice,
    columns.showDiscount,
    columns.showDiscountedPrice,
  ].filter(Boolean).length;

  return columns.showAddToCart ? baseCount + 1 : baseCount;
}

/**
 * Generate CSS grid template columns string
 */
export function generateGridTemplateColumns(
  tableStyle?: string,
  showAddToCart?: boolean,
): string {
  const columnCount = getVisibleColumnCount(tableStyle, showAddToCart);
  return `repeat(${columnCount}, 1fr)`;
}
