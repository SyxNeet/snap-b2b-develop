import React, { useEffect, useState } from "react";
import type { DiscountRange, QuantityBreaksTableProps } from "../types";
import TableRow from "./TableRow";
import {
  checkCustomerConditions,
  getAllSettings,
  sortSettingsByPriority,
  getCustomerData,
  isBreaksEmpty,
  checkTimeConditions,
  checkTypeConditions,
} from "../utils";
import { checkProductConditions } from "../utils/productUltils";
import { formatMoney } from "../utils/formatMoney";
import {
  generateTableContainerStyles,
  getTableStyleClass,
  getTableColumns,
  getVisibleColumnCount,
  sanitizeTableSettings,
} from "../utils/tableStyleUtils";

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

const defaultSettings = {
  id: 12,
  shop: "wizz-snapb2b-dev.myshopify.com",
  name: "qweqwe",
  priority: 1,
  applyCustomerType: "LOGGED_IN_CUSTOMERS",
  applyCustomerValue: [],
  applyMarketsType: null,
  applyMarketsValue: [],
  b2bPricingType: null,
  b2bPricingSetting: null,
  applyProductType: "ALL_PRODUCTS",
  applyProductValue: [],
  priceDisplayType: null,
  startDate: "2025-09-30T14:11:38.783Z",
  endDate: null,
  lastStartDate: null,
  lastEndDate: null,
  createdAt: "2025-09-30T14:11:50.352Z",
  updatedAt: "2025-09-30T14:12:33.872Z",
  settingB2BPricingType: "QUANTITY_BREAK",
  message: "QWEQWE",
  description: "",
  applyCustomerValueJson: [],
  isExcludeCustomer: false,
  excludeCustomerOption: null,
  excludeCustomerValue: null,
  discountRanges: [
    {
      value: "5",
      quantityTo: "30",
      discountType: "percentage",
      quantityFrom: "1",
    },
    {
      value: "10",
      quantityTo: "60",
      discountType: "percentage",
      quantityFrom: "31",
    },
  ],
  combinations: {
    orderDiscounts: false,
    productDiscounts: true,
    shippingDiscounts: false,
  },
  tableSetting: {
    tableStyle: "full-range-discounts-discount-prices",
    borderColor: "#e1e1e1",
    borderStyle: "solid",
    borderWidth: 1,
    borderRadius: 14,
    headerTextSize: 14,
    tableTextColor: "#303030",
    headerTextAlign: "center",
    headerTextColor: "#303030",
    tableHoverTextColor: "#303030",
    tableBackgroundColor: "#ffffff",
    headerBackgroundColor: "#E1E1E1",
    tableHoverBackgroundColor: "#f5f5f5",
  },
  isSetQuantityTo: true,
};

const QuantityBreaksTable: React.FC<QuantityBreaksTableProps> = ({
  moneyFormat,
  className = "",
  tableSettings,
}) => {
  // Get all settings and sort by priority
  const allSettings = getAllSettings();
  const allSettingSortByPriority = sortSettingsByPriority(allSettings);
  const [productDetail, setProductDetail] = useState<any>(null);
  // State to manage loading status of the entire table (prevent concurrent adds)
  const [isTableLoading, setTableLoading] = useState(false);
  const [maxQuantityLimit, setMaxQuantityLimit] = useState<number | undefined>(undefined);

  // Get customer data
  const customerData = getCustomerData();
  const productId = window.sb2bGlData?.currentProduct?.id;


  useEffect(() => {
    const getProductDetail = async () => {
      // Only fetch if productId exists and productDetail is not already set
      if (productId && !productDetail) {
        const foundProduct = window.sb2bB2bProducts.find((product: any) =>
          product.id.includes(String(productId)),
        );
        setProductDetail(foundProduct);
      }
    };
    getProductDetail();
  }, [productId, productDetail]); // Add dependencies to prevent unnecessary re-runs

  useEffect(() => {
    const fetchOrderLimit = async () => {
      if (productDetail) {
        const orderLimits = (window as any).sb2bGlData?.orderLimits || [];
        const matchingLimit = orderLimits.find((limit: any) => {
          if (limit.limitLevel !== "PER_PRODUCT") return false;
          if (limit.limitType !== "MAX_ORDER_QUANTITY") return false;
          
          // Basic match check (simplify for performance)
          const appliesToProduct = limit.applyProductType === "ALL_PRODUCTS" || 
            (limit.applyProductType === "SPECIFIC_PRODUCTS" && limit.applyProductValue.some((p: any) => p.id.split("/").pop() === productDetail.id.toString().split("/").pop()));
            
          return appliesToProduct;
        });

        if (matchingLimit) {
          setMaxQuantityLimit(parseInt(matchingLimit.limitValue, 10));
        }
      }
    };
    fetchOrderLimit();
  }, [productDetail]);

  if (!productDetail) {
    return null;
  }
  // Filter settings based on customer conditions
  let applicableSettings = null;

  if (!window.Shopify.designMode) {
    applicableSettings = allSettingSortByPriority.find((setting) => {

      return (
        checkTypeConditions(setting) &&
        checkCustomerConditions(setting, customerData) &&
        checkProductConditions(setting, productDetail) &&
        checkTimeConditions(setting)
      );
    });
  }
  if (window.Shopify.designMode) {
    applicableSettings = allSettingSortByPriority.find((setting) => {
      return (
        checkTypeConditions(setting) &&
        checkProductConditions(setting, productDetail)
      );
    });
    applicableSettings = applicableSettings || defaultSettings;
  }


  if (!applicableSettings) {
    return null;
  }

  // Get table settings from applicable settings or use props
  const currentTableSettings = tableSettings || applicableSettings.tableSetting;
  const sanitizedTableSettings = currentTableSettings
    ? sanitizeTableSettings(currentTableSettings)
    : undefined;

  // Generate dynamic styles
  const containerStyles = generateTableContainerStyles(sanitizedTableSettings);
  const showAddToCart = !!sanitizedTableSettings?.showAddToCart;
  const tableStyleClass = getTableStyleClass(
    sanitizedTableSettings?.tableStyle,
    showAddToCart,
  );
  const columnConfig = getTableColumns(
    sanitizedTableSettings?.tableStyle,
    showAddToCart,
  );
  const columnCount = getVisibleColumnCount(
    sanitizedTableSettings?.tableStyle,
    showAddToCart,
  );
  const isFourColumnTable = columnCount === 4;

  const discountRanges = applicableSettings.discountRanges;


  const displayBreaks = discountRanges.map((discountRange: DiscountRange) => {
    const discountValue =
      discountRange.discountType === "percentage"
        ? (Number(discountRange.value) * productDetail?.variants[0].price) / 100
        : discountRange.value;
    return {
      ...discountRange,
      unitPrice: formatMoney(
        Math.max(productDetail?.variants[0].price - Number(discountValue), 0),
        moneyFormat,
      ),
      value:
        discountRange.discountType === "percentage"
          ? `${discountRange.value}%`
          : formatMoney(Number(discountRange.value), moneyFormat),
    };
  });

  if (isBreaksEmpty(displayBreaks)) {
    return (
      <div
        className={`quantity-breaks-container ${className} ${tableStyleClass}`}
        style={containerStyles}
      >
        <div className="quantity-breaks-table">
        <div className="quantity-breaks-empty">
          {getTranslatedText('campaignPricing', 'noQuantityBreaks', 'No quantity breaks available')}
        </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`quantity-breaks-container ${className} ${tableStyleClass}${isFourColumnTable ? " qb-table-cols-4" : ""}`}
      style={containerStyles}
    >
      <div className="quantity-breaks-table">
        {/* Header Row */}
        <TableRow
          break={displayBreaks[0]}
          isHeader={true}
          tableSettings={sanitizedTableSettings}
          columnConfig={columnConfig}
          variantId={columnConfig.showAddToCart ? productDetail?.variants?.[0]?.id : undefined}
          maxQuantityLimit={maxQuantityLimit}
        />

        {/* Data Rows */}
        {displayBreaks.map(
          (
            breakData: DiscountRange & { unitPrice: string; value: string },
            index: number,
          ) => (
            <TableRow
              key={index}
              break={breakData}
              tableSettings={sanitizedTableSettings}
              columnConfig={columnConfig}
              setting={applicableSettings}
              variantId={columnConfig.showAddToCart ? productDetail?.variants?.[0]?.id : undefined}
              isTableLoading={isTableLoading}
              setTableLoading={setTableLoading}
              maxQuantityLimit={maxQuantityLimit}
            />
          ),
        )}
      </div>
    </div>
  );
};

export default QuantityBreaksTable;
