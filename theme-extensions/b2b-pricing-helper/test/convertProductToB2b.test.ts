import { assert, test } from "vitest";
import { convertProductToB2bPrice } from "../src/utils";

test("price rule apply to all product", () => {
  const currentCustomerTag = ["VIP"];
  const currentMarketHandle = "non-exist";
  const currentProduct = {
    id: "gid://shopify/Product/9634954412327",
    variants: {
      nodes: [
        {
          id: "gid://shopify/ProductVariant/49388522570023",
          price: {
            amount: "100.0",
            currencyCode: "USD",
          },
        },
        {
          id: "gid://shopify/ProductVariant/49880853709095",
          price: {
            amount: "200.0",
            currencyCode: "USD",
          },
        },
        {
          id: "gid://shopify/ProductVariant/49827531882791",
          price: {
            amount: "300.0",
            currencyCode: "USD",
          },
        },
        {
          id: "gid://shopify/ProductVariant/49880853774631",
          price: {
            amount: "400.0",
            currencyCode: "USD",
          },
        },
      ],
    },
    collections: {
      nodes: [
        {
          id: "gid://shopify/Collection/487537541415",
        },
      ],
    },
  };
  const b2bPriceSettings = [
    {
      id: 1,
      shop: "longbd-dev.myshopify.com",
      status: true,
      name: "name 1",
      priority: 0,
      applyCustomerType: "ALL_CUSTOMERS",
      applyCustomerValue: [],
      applyMarketsType: "ALL_MARKETS",
      applyMarketsValue: [],
      b2bPricingType: "PRICE_RULE",
      b2bPricingSetting: {
        first: "DECREASE",
        third: "10",
        second: "PERCENTAGE",
      },
      applyProductType: "ALL_PRODUCTS",
      applyProductValue: [],
      priceDisplayType: "SHOW_NEW_PRICE",
      createdAt: "2025-04-14T02:30:10.762Z",
      updatedAt: "2025-04-14T03:08:02.321Z",
    },
  ];

  const result = convertProductToB2bPrice(
    currentCustomerTag,
    currentMarketHandle,
    currentProduct,
    b2bPriceSettings,
  );

  assert.deepEqual(result, {
    id: "gid://shopify/Product/9634954412327",
    variants: {
      nodes: [
        {
          id: "gid://shopify/ProductVariant/49388522570023",
          price: {
            amount: "90",
            currencyCode: "USD",
          },
        },
        {
          id: "gid://shopify/ProductVariant/49880853709095",
          price: {
            amount: "180",
            currencyCode: "USD",
          },
        },
        {
          id: "gid://shopify/ProductVariant/49827531882791",
          price: {
            amount: "270",
            currencyCode: "USD",
          },
        },
        {
          id: "gid://shopify/ProductVariant/49880853774631",
          price: {
            amount: "360",
            currencyCode: "USD",
          },
        },
      ],
    },
    collections: {
      nodes: [
        {
          id: "gid://shopify/Collection/487537541415",
        },
      ],
    },
  });
});

test("price rule apply to specific product variant", () => {
  const currentCustomerTag = ["VIP"];
  const currentMarketHandle = "non-exist";
  const currentProduct = {
    id: "gid://shopify/Product/9634954412327",
    variants: {
      nodes: [
        {
          id: "gid://shopify/ProductVariant/49388522570023",
          price: {
            amount: "100.0",
            currencyCode: "USD",
          },
        },
        {
          id: "gid://shopify/ProductVariant/49880853709095",
          price: {
            amount: "200.0",
            currencyCode: "USD",
          },
        },
        {
          id: "gid://shopify/ProductVariant/49827531882791",
          price: {
            amount: "300.0",
            currencyCode: "USD",
          },
        },
        {
          id: "gid://shopify/ProductVariant/49880853774631",
          price: {
            amount: "400.0",
            currencyCode: "USD",
          },
        },
      ],
    },
    collections: {
      nodes: [
        {
          id: "gid://shopify/Collection/487537541415",
        },
      ],
    },
  };
  const b2bPriceSettings = [
    {
      id: 1,
      shop: "longbd-dev.myshopify.com",
      status: true,
      name: "name 1",
      priority: 0,
      applyCustomerType: "ALL_CUSTOMERS",
      applyCustomerValue: [],
      applyMarketsType: "ALL_MARKETS",
      applyMarketsValue: [],
      b2bPricingType: "PRICE_RULE",
      b2bPricingSetting: {
        first: "DECREASE",
        third: "10",
        second: "PERCENTAGE",
      },
      applyProductType: "SPECIFIC_PRODUCTS",
      applyProductValue: [
        {
          id: "gid://shopify/Product/9634954412327",
          variants: [
            {
              id: "gid://shopify/ProductVariant/49388522570023",
            },
          ],
        },
      ],
      priceDisplayType: "SHOW_NEW_PRICE",
      startDate: "2025-04-14T02:25:13.586Z",
      endDate: null,
      createdAt: "2025-04-14T02:30:10.762Z",
      updatedAt: "2025-04-14T03:47:08.739Z",
    },
  ];

  const result = convertProductToB2bPrice(
    currentCustomerTag,
    currentMarketHandle,
    currentProduct,
    b2bPriceSettings,
  );

  assert.deepEqual(result, {
    id: "gid://shopify/Product/9634954412327",
    variants: {
      nodes: [
        {
          id: "gid://shopify/ProductVariant/49388522570023",
          price: {
            amount: "90",
            currencyCode: "USD",
          },
        },
        {
          id: "gid://shopify/ProductVariant/49880853709095",
          price: {
            amount: "200.0",
            currencyCode: "USD",
          },
        },
        {
          id: "gid://shopify/ProductVariant/49827531882791",
          price: {
            amount: "300.0",
            currencyCode: "USD",
          },
        },
        {
          id: "gid://shopify/ProductVariant/49880853774631",
          price: {
            amount: "400.0",
            currencyCode: "USD",
          },
        },
      ],
    },
    collections: {
      nodes: [
        {
          id: "gid://shopify/Collection/487537541415",
        },
      ],
    },
  });
});

test("price rule apply to specific collections", () => {
  const currentCustomerTag = ["VIP"];
  const currentMarketHandle = "non-exist";
  const currentProduct = {
    id: "gid://shopify/Product/9634954412327",
    variants: {
      nodes: [
        {
          id: "gid://shopify/ProductVariant/49388522570023",
          price: {
            amount: "100.0",
            currencyCode: "USD",
          },
        },
        {
          id: "gid://shopify/ProductVariant/49880853709095",
          price: {
            amount: "200.0",
            currencyCode: "USD",
          },
        },
      ],
    },
    collections: {
      nodes: [
        {
          id: "gid://shopify/Collection/487537541415",
        },
      ],
    },
  };
  const b2bPriceSettings = [
    {
      id: 1,
      shop: "longbd-dev.myshopify.com",
      status: true,
      name: "name 1",
      priority: 0,
      applyCustomerType: "ALL_CUSTOMERS",
      applyCustomerValue: [],
      applyMarketsType: "ALL_MARKETS",
      applyMarketsValue: [],
      b2bPricingType: "PRICE_RULE",
      b2bPricingSetting: {
        first: "DECREASE",
        third: "10",
        second: "PERCENTAGE",
      },
      applyProductType: "SPECIFIC_COLLECTIONS",
      applyProductValue: [
        {
          id: "gid://shopify/Collection/487537541415",
          title: "Automated Collection",
          productsCount: 8,
        },
      ],
      priceDisplayType: "SHOW_NEW_PRICE",
      startDate: "2025-04-14T02:25:13.586Z",
      endDate: null,
      createdAt: "2025-04-14T02:30:10.762Z",
      updatedAt: "2025-04-14T04:16:42.172Z",
    },
  ];

  const result = convertProductToB2bPrice(
    currentCustomerTag,
    currentMarketHandle,
    currentProduct,
    b2bPriceSettings,
  );

  assert.deepEqual(result, {
    id: "gid://shopify/Product/9634954412327",
    variants: {
      nodes: [
        {
          id: "gid://shopify/ProductVariant/49388522570023",
          price: {
            amount: "90",
            currencyCode: "USD",
          },
        },
        {
          id: "gid://shopify/ProductVariant/49880853709095",
          price: {
            amount: "180",
            currencyCode: "USD",
          },
        },
      ],
    },
    collections: {
      nodes: [
        {
          id: "gid://shopify/Collection/487537541415",
        },
      ],
    },
  });
});

test("price rule apply to specific collections", () => {
  const currentCustomerTag = ["VIP"];
  const currentMarketHandle = "non-exist";
  const currentProduct = {
    id: "gid://shopify/Product/9634954412327",
    variants: {
      nodes: [
        {
          id: "gid://shopify/ProductVariant/49388522570023",
          price: {
            amount: "100.0",
            currencyCode: "USD",
          },
        },
        {
          id: "gid://shopify/ProductVariant/49880853709095",
          price: {
            amount: "200.0",
            currencyCode: "USD",
          },
        },
        {
          id: "gid://shopify/ProductVariant/49827531882791",
          price: {
            amount: "300.0",
            currencyCode: "USD",
          },
        },
        {
          id: "gid://shopify/ProductVariant/49880853774631",
          price: {
            amount: "400.0",
            currencyCode: "USD",
          },
        },
      ],
    },
    collections: {
      nodes: [
        {
          id: "gid://shopify/Collection/487537541415",
        },
      ],
    },
  };
  const b2bPriceSettings = [
    {
      id: 1,
      shop: "longbd-dev.myshopify.com",
      status: true,
      name: "name 1",
      priority: 0,
      applyCustomerType: "ALL_CUSTOMERS",
      applyCustomerValue: [],
      applyMarketsType: "ALL_MARKETS",
      applyMarketsValue: [],
      b2bPricingType: "PRICE_LIST",
      b2bPricingSetting: [
        {
          id: "gid://shopify/Product/9634954412327",
          pid: "gid://shopify/Product/9634954412327",
          title: "The Complete Snowboard",
          images: [
            {
              id: "gid://shopify/ProductImage/47634846318887",
              altText:
                "Top and bottom view of a snowboard. The top view shows abstract circles and lines in shades of\n          teal. The bottom view shows abstract circles and lines in shades of purple and blue with the text “SHOPIFY”\n          in a sans serif typeface on top.",
              originalSrc:
                "https://cdn.shopify.com/s/files/1/0907/2430/3143/files/Main_589fc064-24a2-4236-9eaf-13b2bd35d21d.jpg?v=1732265834",
            },
            {
              id: "gid://shopify/ProductImage/47839049711911",
              originalSrc:
                "https://cdn.shopify.com/s/files/1/0907/2430/3143/files/qr_vcb_94517893-ea4c-463d-871d-38499372a5d6.jpg?v=1734321153",
            },
          ],
          variants: [
            {
              id: "gid://shopify/ProductVariant/49388522570023",
              vid: "gid://shopify/ProductVariant/49388522570023",
              price: "100.00",
              title: "34 / Black / Acrylic",
              newPrice: "50",
              inventoryQuantity: 6,
            },
            {
              id: "gid://shopify/ProductVariant/49880853709095",
              vid: "gid://shopify/ProductVariant/49880853709095",
              price: "200.00",
              title: "34 / Black / Bamboo",
              newPrice: "60",
              inventoryQuantity: 10,
            },
            {
              id: "gid://shopify/ProductVariant/49827531882791",
              vid: "gid://shopify/ProductVariant/49827531882791",
              price: "300.00",
              title: "36 / Black / Acrylic",
              newPrice: "70",
              inventoryQuantity: 10,
            },
          ],
          totalInventory: 36,
        },
      ],
      applyProductType: "ALL_PRODUCTS",
      applyProductValue: [],
      priceDisplayType: "SHOW_NEW_PRICE",
      startDate: "2025-04-14T02:25:13.586Z",
      endDate: null,
      createdAt: "2025-04-14T02:30:10.762Z",
      updatedAt: "2025-04-14T06:01:06.441Z",
    },
  ];

  const result = convertProductToB2bPrice(
    currentCustomerTag,
    currentMarketHandle,
    currentProduct,
    b2bPriceSettings,
  );

  assert.deepEqual(result, {
    id: "gid://shopify/Product/9634954412327",
    variants: {
      nodes: [
        {
          id: "gid://shopify/ProductVariant/49388522570023",
          price: {
            amount: "50",
            currencyCode: "USD",
          },
        },
        {
          id: "gid://shopify/ProductVariant/49880853709095",
          price: {
            amount: "60",
            currencyCode: "USD",
          },
        },
        {
          id: "gid://shopify/ProductVariant/49827531882791",
          price: {
            amount: "70",
            currencyCode: "USD",
          },
        },
        {
          id: "gid://shopify/ProductVariant/49880853774631",
          price: {
            amount: "400.0",
            currencyCode: "USD",
          },
        },
      ],
    },
    collections: {
      nodes: [
        {
          id: "gid://shopify/Collection/487537541415",
        },
      ],
    },
  });
});
