import { json, type ActionFunctionArgs } from "@remix-run/node";
import { type RequestData } from "~/interfaces/calculate-b2b-price.interface";
import { getActiveB2bPriceSettings } from "~/services/b2b-pricing.server";
import {
  convertB2bProductsToCartAttributes,
  convertProductToB2bProduct,
  getProductDetails,
} from "~/services/calculate-b2b-price.server";
import prisma from "~/services/db.server";
import { authenticate } from "~/services/shopify.server";

interface UnifiedPricingSetting {
  id: number;
  priority: number;
  settingB2BPricingType: "B2B_PRICE" | "QUANTITY_BREAK";
  name: string;
  [key: string]: any;
}

async function getAllActivePricingSettings(shop: string) {
  const now = new Date();

  const allSettings = await prisma.settingB2BPricing.findMany({
    where: {
      shop,
      startDate: {
        lte: now,
      },
      OR: [
        {
          endDate: {
            gte: now,
          },
        },
        {
          endDate: null,
        },
      ],
    },
    select: {
      id: true,
      shop: true,
      name: true,
      priority: true,
      settingB2BPricingType: true,

      // B2B Price fields
      b2bPricingType: true,
      b2bPricingSetting: true,
      applyCustomerType: true,
      applyCustomerValue: true,
      applyMarketsType: true,
      applyMarketsValue: true,
      applyProductType: true,
      applyProductValue: true,

      // Quantity Break fields
      message: true,
      applyCustomerValueJson: true,
      isExcludeCustomer: true,
      excludeCustomerOption: true,
      excludeCustomerValue: true,
      isExcludeProducts: true,
      excludeProductOption: true,
      excludeProductsValue: true,
      discountRanges: true,
      isSetQuantityTo: true,

      // Dates (used in checkTimeConditions, already filtered in WHERE but needed in response)
      startDate: true,
      endDate: true,
    },
    orderBy: {
      priority: "asc",
    },
  });

  const activeB2bPriceSettings = allSettings.filter(
    (s) => s.settingB2BPricingType !== "QUANTITY_BREAK",
  );
  const activeQuantityBreakSettings = allSettings.filter(
    (s) => s.settingB2BPricingType === "QUANTITY_BREAK",
  );

  return { activeB2bPriceSettings, activeQuantityBreakSettings };
}

async function getCustomerFromServer(graphql: any, customerId: number) {
  if (!customerId) return null;
  try {
    const customer = await graphql(
      `
        query GetCustomer($id: ID!) {
          customer(id: $id) {
            tags
            id
          }
        }
      `,
      {
        variables: {
          id: `gid://shopify/Customer/${customerId}`,
        },
      },
    );
    const data = await customer.json();

    return data.data.customer;
  } catch (error) {
    console.error("Error getting customer from server:", error);
    return null;
  }
}

function calculateTotalQuantityFromCart(
  productsInCart: Array<{ variantId: number; quantity: number }>,
): number {
  return productsInCart.reduce(
    (total, item) => total + (item.quantity || 0),
    0,
  );
}

function convertProductWithUnifiedPricing(
  requestData: RequestData,
  product: any,
  allUnifiedSettings: UnifiedPricingSetting[],
  totalQuantity: number,
  customerFromServer: any,
) {
  // Add quantity information to variants for quantity break calculation
  const variantsWithQuantity = product.variants.nodes.map((variant: any) => {
    const matchVariant = requestData.productsInCart.find((cartItem) =>
      variant.id.includes(String(cartItem.variantId)),
    );
    return {
      ...variant,
      quantity: matchVariant?.quantity || 1,
    };
  });

  const productWithQuantity = {
    ...product,
    variants: {
      nodes: variantsWithQuantity,
    },
  };

  // Apply the unified pricing logic (will handle both B2B and quantity break)
  return convertProductToB2bProduct(
    customerFromServer?.tags,
    requestData.marketHandle,
    productWithQuantity,
    allUnifiedSettings,
    customerFromServer,
  );
}

export async function action({ request }: ActionFunctionArgs) {
  try {
    const { session, admin } = await authenticate.public.appProxy(request);

    if (!admin) {
      return json(
        {
          success: false,
          error: "Unauthorized",
        },
        {
          status: 401,
        },
      );
    }

    const requestData: RequestData = await request.json();

    // Validate request data
    if (
      !requestData.productsInCart ||
      requestData.productsInCart.length === 0
    ) {
      return json(
        {
          success: false,
          error: "No products in cart",
        },
        {
          status: 400,
        },
      );
    }

    // Get all pricing settings in 1 query instead of 2
    // Skip customer API call if customer data is already provided from frontend
    const shouldFetchCustomer =
      requestData?.customer?.id &&
      (!requestData?.customer?.tags ||
        requestData?.customer?.tags?.length === 0);

    const [settingsResult, customerFromServerRaw] = await Promise.all([
      getAllActivePricingSettings(session.shop),
      shouldFetchCustomer
        ? getCustomerFromServer(admin.graphql, requestData.customer.id)
        : Promise.resolve(null),
    ]);

    const { activeB2bPriceSettings, activeQuantityBreakSettings } =
      settingsResult;

    // Merge customer data - prefer frontend data to avoid extra API call
    const mergedCustomer = customerFromServerRaw || requestData?.customer;
    if (
      mergedCustomer &&
      requestData?.customer?.quantityBreakSegmentMembership
    ) {
      mergedCustomer.quantityBreakSegmentMembership =
        requestData.customer.quantityBreakSegmentMembership;
    }

    if (
      mergedCustomer &&
      !customerFromServerRaw &&
      requestData?.customer?.tags
    ) {
      mergedCustomer.tags = requestData.customer.tags;
    }

    // Early return if no active pricing settings
    if (
      activeB2bPriceSettings.length === 0 &&
      activeQuantityBreakSettings.length === 0
    ) {
      return json({
        success: true,
        cartAttributes: { variants: [] },
        meta: {
          totalQuantity: 0,
          totalDiscountAmount: 0,
          appliedSettings: [],
          calculationTimestamp: new Date().toISOString(),
        },
      });
    }

    // Combine and sort all settings by priority (0 = highest priority)
    const allUnifiedSettings: UnifiedPricingSetting[] = [
      ...activeB2bPriceSettings.map((setting: any) => ({
        ...setting,
        settingB2BPricingType:
          setting.settingB2BPricingType || ("B2B_PRICE" as const),
      })),
      ...activeQuantityBreakSettings.map((setting: any) => ({
        ...setting,
        settingB2BPricingType: "QUANTITY_BREAK" as const,
      })),
    ].sort((a, b) => a.priority - b.priority);

    // Check if we need to fetch collections - skip if no settings use collections
    const needsCollections = allUnifiedSettings.some(
      (s) =>
        s.applyProductType === "SPECIFIC_COLLECTIONS" ||
        s.excludeProductOption === "SPECIFIC_COLLECTIONS",
    );

    // Get product details from Shopify
    const productDetails = await getProductDetails(
      admin?.graphql,
      requestData.productsInCart,
      needsCollections,
    );

    if (!productDetails || productDetails.length === 0) {
      return json(
        {
          success: false,
          error: "No product details found",
        },
        {
          status: 404,
        },
      );
    }

    // Calculate total quantity for quantity break evaluation
    const totalQuantity = calculateTotalQuantityFromCart(
      requestData.productsInCart,
    );

    // Process each product with unified pricing logic
    const convertedProducts = productDetails.map((product) => {
      const convertedProduct = convertProductWithUnifiedPricing(
        requestData,
        product,
        allUnifiedSettings,
        totalQuantity,
        mergedCustomer,
      );

      return convertedProduct;
    });

    // Convert to cart attributes format
    const cartAttributes = convertB2bProductsToCartAttributes(
      convertedProducts as any,
    );
    // Calculate summary statistics
    const totalDiscountAmount = cartAttributes.variants.reduce(
      (sum, variant) => sum + (variant.discountAmount || 0),
      0,
    );

    const appliedSettings = [
      ...new Set(
        cartAttributes.variants
          .filter((variant) => variant.pricingSettingId !== -1)
          .map((variant) => variant.pricingSettingId),
      ),
    ];

    const settingsSummary = appliedSettings.map((settingId) => {
      const setting = allUnifiedSettings.find((s) => s.id === settingId);
      return {
        id: settingId,
        name: setting?.name || "Unknown",
        type: setting?.settingB2BPricingType || "Unknown",
        priority: setting?.priority ?? -1,
      };
    });

    return json({
      success: true,
      cartAttributes,
      meta: {
        totalQuantity,
        totalDiscountAmount,
        appliedSettings: settingsSummary,
        calculationTimestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error("Error in calculate-b2b-price API:", error);

    return json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Internal server error",
        details:
          process.env.NODE_ENV === "development" ? String(error) : undefined,
      },
      {
        status: 500,
      },
    );
  }
}
