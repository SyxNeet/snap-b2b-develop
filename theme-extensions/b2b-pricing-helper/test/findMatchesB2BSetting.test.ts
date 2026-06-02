import { assert, expect, test } from "vitest";
import { findB2BPricingSetting } from "../src/utils";

test("find matches b2b pricing setting #1", () => {
  const currentCustomerTag = ["B2B", "VIP"];
  const currentMarketHandle = "vn";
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
  };
  const b2bPriceSettings = [
    {
      id: 5,
      status: true,
      priority: 0,
      applyCustomerType: "CUSTOMER_TAGS",
      applyCustomerValue: ["B2B", "snap-b2b"],
      applyMarketsType: "SPECIFIC_MARKETS",
      applyMarketsValue: ["argentina", "vn"],
      b2bPricingType: "PRICE_RULE",
      b2bPricingSetting: {
        first: "DECREASE",
        third: "50",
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
            {
              id: "gid://shopify/ProductVariant/49880853709095",
            },
            {
              id: "gid://shopify/ProductVariant/49827531882791",
            },
            {
              id: "gid://shopify/ProductVariant/49880853774631",
            },
          ],
        },
      ],
      startDate: "2025-04-13T07:10:04.551Z",
      endDate: null,
    },
    {
      id: 8,
      status: true,
      priority: 2,
      applyCustomerType: "ALL_CUSTOMERS",
      applyMarketsType: "ALL_MARKETS",
      b2bPricingType: "PRICE_LIST",
      b2bPricingSetting: [
        {
          id: "gid://shopify/Product/9634954412327",
          variants: [
            {
              id: "gid://shopify/ProductVariant/49388522570023",
            },
            {
              id: "gid://shopify/ProductVariant/49880853709095",
            },
            {
              id: "gid://shopify/ProductVariant/49827531882791",
            },
            {
              id: "gid://shopify/ProductVariant/49880853774631",
            },
          ],
        },
      ],
      startDate: "2025-04-13T08:59:25.099Z",
      endDate: null,
    },
  ];

  const result = findB2BPricingSetting(
    currentCustomerTag,
    currentMarketHandle,
    currentProduct,
    b2bPriceSettings,
  );

  assert.deepEqual(result, {
    id: 5,
    status: true,
    priority: 0,
    applyCustomerType: "CUSTOMER_TAGS",
    applyCustomerValue: ["B2B", "snap-b2b"],
    applyMarketsType: "SPECIFIC_MARKETS",
    applyMarketsValue: ["argentina", "vn"],
    b2bPricingType: "PRICE_RULE",
    b2bPricingSetting: {
      first: "DECREASE",
      third: "50",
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
          {
            id: "gid://shopify/ProductVariant/49880853709095",
          },
          {
            id: "gid://shopify/ProductVariant/49827531882791",
          },
          {
            id: "gid://shopify/ProductVariant/49880853774631",
          },
        ],
      },
    ],
    startDate: "2025-04-13T07:10:04.551Z",
    endDate: null,
  });
});

test("list b2b price is empty", () => {
  const currentCustomerTag = ["B2B", "VIP"];
  const currentMarketHandle = "vn";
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
  };
  const b2bPriceSettings = [];

  const result = findB2BPricingSetting(
    currentCustomerTag,
    currentMarketHandle,
    currentProduct,
    b2bPriceSettings,
  );

  expect(result).toBeNull();
});

test("find matches b2b pricing setting #3", () => {
  const currentCustomerTag = ["B2B", "VIP"];
  const currentMarketHandle = "vn";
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
  };
  const b2bPriceSettings = [
    {
      id: 9,
      shop: "longbd-dev.myshopify.com",
      status: true,
      name: "1",
      priority: 0,
      applyCustomerType: "ALL_CUSTOMERS",
      applyCustomerValue: [],
      applyMarketsType: "ALL_MARKETS",
      applyMarketsValue: [],
      b2bPricingType: "PRICE_RULE",
      b2bPricingSetting: {
        first: "DECREASE",
        third: "0",
        second: "PERCENTAGE",
      },
      applyProductType: "ALL_PRODUCTS",
      applyProductValue: [],
      priceDisplayType: "SHOW_NEW_PRICE",
      startDate: "2025-04-13T09:41:40.905Z",
      endDate: null,
      createdAt: "2025-04-13T09:41:58.578Z",
      updatedAt: "2025-04-13T09:41:58.578Z",
    },
  ];

  const result = findB2BPricingSetting(
    currentCustomerTag,
    currentMarketHandle,
    currentProduct,
    b2bPriceSettings,
  );

  assert.deepEqual(result, {
    id: 9,
    shop: "longbd-dev.myshopify.com",
    status: true,
    name: "1",
    priority: 0,
    applyCustomerType: "ALL_CUSTOMERS",
    applyCustomerValue: [],
    applyMarketsType: "ALL_MARKETS",
    applyMarketsValue: [],
    b2bPricingType: "PRICE_RULE",
    b2bPricingSetting: {
      first: "DECREASE",
      third: "0",
      second: "PERCENTAGE",
    },
    applyProductType: "ALL_PRODUCTS",
    applyProductValue: [],
    priceDisplayType: "SHOW_NEW_PRICE",
    startDate: "2025-04-13T09:41:40.905Z",
    endDate: null,
    createdAt: "2025-04-13T09:41:58.578Z",
    updatedAt: "2025-04-13T09:41:58.578Z",
  });
});

test("find matches b2b pricing setting #4", () => {
  const currentCustomerTag = ["B2B", "VIP"];
  const currentMarketHandle = "vn";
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
  };
  const b2bPriceSettings = [
    {
      id: 9,
      shop: "longbd-dev.myshopify.com",
      status: true,
      name: "1",
      priority: 0,
      applyCustomerType: "ALL_CUSTOMERS",
      applyCustomerValue: [],
      applyMarketsType: "ALL_MARKETS",
      applyMarketsValue: [],
      b2bPricingType: "PRICE_RULE",
      b2bPricingSetting: {
        first: "DECREASE",
        third: "0",
        second: "PERCENTAGE",
      },
      applyProductType: "SPECIFIC_PRODUCTS",
      applyProductValue: [
        {
          id: "gid://shopify/Product/9634954379559",
          pid: "gid://shopify/Product/9634954379559",
          title: "Gift Card",
          images: [
            {
              id: "gid://shopify/ProductImage/47634846253351",
              altText: "Gift card that shows text: Generated data gift card",
              originalSrc:
                "https://cdn.shopify.com/s/files/1/0907/2430/3143/files/gift_card.png?v=1732265834",
            },
            {
              id: "gid://shopify/ProductImage/47681811775783",
              originalSrc:
                "https://cdn.shopify.com/s/files/1/0907/2430/3143/files/bang_gia_quizlet_plus.jpg?v=1732711268",
            },
            {
              id: "gid://shopify/ProductImage/47681813217575",
              originalSrc:
                "https://cdn.shopify.com/s/files/1/0907/2430/3143/files/qr_vcb_79d8ed4a-88db-4bad-b6f1-edf232ec9e4a.jpg?v=1732711296",
            },
            {
              id: "gid://shopify/ProductImage/47634846515495",
              altText: "A bar of purple wax",
              originalSrc:
                "https://cdn.shopify.com/s/files/1/0907/2430/3143/files/wax-special.png?v=1732265834",
            },
            {
              id: "gid://shopify/ProductImage/47634846482727",
              altText: "a small cube of wax",
              originalSrc:
                "https://cdn.shopify.com/s/files/1/0907/2430/3143/files/sample-normal-wax.png?v=1732265834",
            },
          ],
          variants: [
            {
              id: "gid://shopify/ProductVariant/49388522373415",
              vid: "gid://shopify/ProductVariant/49388522373415",
              price: "10.00",
              title: "$10",
              newPrice: "10.00",
              inventoryQuantity: 3,
            },
            {
              id: "gid://shopify/ProductVariant/49388522438951",
              vid: "gid://shopify/ProductVariant/49388522438951",
              price: "25.00",
              title: "$25",
              newPrice: "25.00",
              inventoryQuantity: 5,
            },
            {
              id: "gid://shopify/ProductVariant/49388522471719",
              vid: "gid://shopify/ProductVariant/49388522471719",
              price: "50.00",
              title: "$50",
              newPrice: "50.00",
              inventoryQuantity: 5,
            },
            {
              id: "gid://shopify/ProductVariant/49388522504487",
              vid: "gid://shopify/ProductVariant/49388522504487",
              price: "100.00",
              title: "$100",
              newPrice: "100.00",
              inventoryQuantity: 5,
            },
          ],
          totalInventory: 18,
        },
      ],
      priceDisplayType: "SHOW_NEW_PRICE",
      startDate: "2025-04-13T09:41:40.905Z",
      endDate: null,
      createdAt: "2025-04-13T09:41:58.578Z",
      updatedAt: "2025-04-13T09:45:12.351Z",
    },
  ];

  const result = findB2BPricingSetting(
    currentCustomerTag,
    currentMarketHandle,
    currentProduct,
    b2bPriceSettings,
  );

  assert.deepEqual(result, null);
});

test("find matches b2b pricing setting #5", () => {
  const currentCustomerTag = ["B2B", "VIP"];
  const currentMarketHandle = "vn";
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
  };
  const b2bPriceSettings = [
    {
      id: 9,
      shop: "longbd-dev.myshopify.com",
      status: true,
      name: "1",
      priority: 0,
      applyCustomerType: "ALL_CUSTOMERS",
      applyCustomerValue: [],
      applyMarketsType: "ALL_MARKETS",
      applyMarketsValue: [],
      b2bPricingType: "PRICE_RULE",
      b2bPricingSetting: {
        first: "DECREASE",
        third: "0",
        second: "PERCENTAGE",
      },
      applyProductType: "SPECIFIC_PRODUCTS",
      applyProductValue: [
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
              newPrice: "100.00",
              inventoryQuantity: 6,
            },
            {
              id: "gid://shopify/ProductVariant/49880853709095",
              vid: "gid://shopify/ProductVariant/49880853709095",
              price: "200.00",
              title: "34 / Black / Bamboo",
              newPrice: "200.00",
              inventoryQuantity: 10,
            },
            {
              id: "gid://shopify/ProductVariant/49827531882791",
              vid: "gid://shopify/ProductVariant/49827531882791",
              price: "300.00",
              title: "36 / Black / Acrylic",
              newPrice: "300.00",
              inventoryQuantity: 10,
            },
            {
              id: "gid://shopify/ProductVariant/49880853774631",
              vid: "gid://shopify/ProductVariant/49880853774631",
              price: "400.00",
              title: "36 / Black / Bamboo",
              newPrice: "400.00",
              inventoryQuantity: 10,
            },
          ],
          totalInventory: 36,
        },
      ],
      priceDisplayType: "SHOW_NEW_PRICE",
      startDate: "2025-04-13T09:41:40.905Z",
      endDate: null,
      createdAt: "2025-04-13T09:41:58.578Z",
      updatedAt: "2025-04-13T09:46:22.332Z",
    },
  ];

  const result = findB2BPricingSetting(
    currentCustomerTag,
    currentMarketHandle,
    currentProduct,
    b2bPriceSettings,
  );

  assert.deepEqual(result, {
    id: 9,
    shop: "longbd-dev.myshopify.com",
    status: true,
    name: "1",
    priority: 0,
    applyCustomerType: "ALL_CUSTOMERS",
    applyCustomerValue: [],
    applyMarketsType: "ALL_MARKETS",
    applyMarketsValue: [],
    b2bPricingType: "PRICE_RULE",
    b2bPricingSetting: {
      first: "DECREASE",
      third: "0",
      second: "PERCENTAGE",
    },
    applyProductType: "SPECIFIC_PRODUCTS",
    applyProductValue: [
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
            newPrice: "100.00",
            inventoryQuantity: 6,
          },
          {
            id: "gid://shopify/ProductVariant/49880853709095",
            vid: "gid://shopify/ProductVariant/49880853709095",
            price: "200.00",
            title: "34 / Black / Bamboo",
            newPrice: "200.00",
            inventoryQuantity: 10,
          },
          {
            id: "gid://shopify/ProductVariant/49827531882791",
            vid: "gid://shopify/ProductVariant/49827531882791",
            price: "300.00",
            title: "36 / Black / Acrylic",
            newPrice: "300.00",
            inventoryQuantity: 10,
          },
          {
            id: "gid://shopify/ProductVariant/49880853774631",
            vid: "gid://shopify/ProductVariant/49880853774631",
            price: "400.00",
            title: "36 / Black / Bamboo",
            newPrice: "400.00",
            inventoryQuantity: 10,
          },
        ],
        totalInventory: 36,
      },
    ],
    priceDisplayType: "SHOW_NEW_PRICE",
    startDate: "2025-04-13T09:41:40.905Z",
    endDate: null,
    createdAt: "2025-04-13T09:41:58.578Z",
    updatedAt: "2025-04-13T09:46:22.332Z",
  });
});

test("find matches b2b pricing setting: 1 b2b price setting, logged in customer, all market, price rule, specific product", () => {
  const currentCustomerTag = ["B2B", "VIP"];
  const currentMarketHandle = "vn";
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
  };
  const b2bPriceSettings = [
    {
      id: 9,
      shop: "longbd-dev.myshopify.com",
      status: true,
      name: "1",
      priority: 0,
      applyCustomerType: "LOGGED_IN_CUSTOMERS",
      applyCustomerValue: [],
      applyMarketsType: "ALL_MARKETS",
      applyMarketsValue: [],
      b2bPricingType: "PRICE_RULE",
      b2bPricingSetting: {
        first: "DECREASE",
        third: "0",
        second: "PERCENTAGE",
      },
      applyProductType: "SPECIFIC_PRODUCTS",
      applyProductValue: [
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
              newPrice: "100.00",
              inventoryQuantity: 6,
            },
            {
              id: "gid://shopify/ProductVariant/49880853709095",
              vid: "gid://shopify/ProductVariant/49880853709095",
              price: "200.00",
              title: "34 / Black / Bamboo",
              newPrice: "200.00",
              inventoryQuantity: 10,
            },
            {
              id: "gid://shopify/ProductVariant/49827531882791",
              vid: "gid://shopify/ProductVariant/49827531882791",
              price: "300.00",
              title: "36 / Black / Acrylic",
              newPrice: "300.00",
              inventoryQuantity: 10,
            },
            {
              id: "gid://shopify/ProductVariant/49880853774631",
              vid: "gid://shopify/ProductVariant/49880853774631",
              price: "400.00",
              title: "36 / Black / Bamboo",
              newPrice: "400.00",
              inventoryQuantity: 10,
            },
          ],
          totalInventory: 36,
        },
      ],
      priceDisplayType: "SHOW_NEW_PRICE",
      startDate: "2025-04-13T09:41:40.905Z",
      endDate: null,
      createdAt: "2025-04-13T09:41:58.578Z",
      updatedAt: "2025-04-13T09:49:23.265Z",
    },
  ];

  const result = findB2BPricingSetting(
    currentCustomerTag,
    currentMarketHandle,
    currentProduct,
    b2bPriceSettings,
  );

  assert.deepEqual(result, {
    id: 9,
    shop: "longbd-dev.myshopify.com",
    status: true,
    name: "1",
    priority: 0,
    applyCustomerType: "LOGGED_IN_CUSTOMERS",
    applyCustomerValue: [],
    applyMarketsType: "ALL_MARKETS",
    applyMarketsValue: [],
    b2bPricingType: "PRICE_RULE",
    b2bPricingSetting: {
      first: "DECREASE",
      third: "0",
      second: "PERCENTAGE",
    },
    applyProductType: "SPECIFIC_PRODUCTS",
    applyProductValue: [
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
            newPrice: "100.00",
            inventoryQuantity: 6,
          },
          {
            id: "gid://shopify/ProductVariant/49880853709095",
            vid: "gid://shopify/ProductVariant/49880853709095",
            price: "200.00",
            title: "34 / Black / Bamboo",
            newPrice: "200.00",
            inventoryQuantity: 10,
          },
          {
            id: "gid://shopify/ProductVariant/49827531882791",
            vid: "gid://shopify/ProductVariant/49827531882791",
            price: "300.00",
            title: "36 / Black / Acrylic",
            newPrice: "300.00",
            inventoryQuantity: 10,
          },
          {
            id: "gid://shopify/ProductVariant/49880853774631",
            vid: "gid://shopify/ProductVariant/49880853774631",
            price: "400.00",
            title: "36 / Black / Bamboo",
            newPrice: "400.00",
            inventoryQuantity: 10,
          },
        ],
        totalInventory: 36,
      },
    ],
    priceDisplayType: "SHOW_NEW_PRICE",
    startDate: "2025-04-13T09:41:40.905Z",
    endDate: null,
    createdAt: "2025-04-13T09:41:58.578Z",
    updatedAt: "2025-04-13T09:49:23.265Z",
  });
});

test("find matches b2b pricing setting: 1 b2b price setting, non logged in customer, all market, price rule, specific product", () => {
  const currentCustomerTag = ["B2B", "VIP"];
  const currentMarketHandle = "vn";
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
  };
  const b2bPriceSettings = [
    {
      id: 9,
      shop: "longbd-dev.myshopify.com",
      status: true,
      name: "1",
      priority: 0,
      applyCustomerType: "NON_LOGGED_IN_CUSTOMERS",
      applyCustomerValue: [],
      applyMarketsType: "ALL_MARKETS",
      applyMarketsValue: [],
      b2bPricingType: "PRICE_RULE",
      b2bPricingSetting: {
        first: "DECREASE",
        third: "0",
        second: "PERCENTAGE",
      },
      applyProductType: "SPECIFIC_PRODUCTS",
      applyProductValue: [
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
              newPrice: "100.00",
              inventoryQuantity: 6,
            },
            {
              id: "gid://shopify/ProductVariant/49880853709095",
              vid: "gid://shopify/ProductVariant/49880853709095",
              price: "200.00",
              title: "34 / Black / Bamboo",
              newPrice: "200.00",
              inventoryQuantity: 10,
            },
            {
              id: "gid://shopify/ProductVariant/49827531882791",
              vid: "gid://shopify/ProductVariant/49827531882791",
              price: "300.00",
              title: "36 / Black / Acrylic",
              newPrice: "300.00",
              inventoryQuantity: 10,
            },
            {
              id: "gid://shopify/ProductVariant/49880853774631",
              vid: "gid://shopify/ProductVariant/49880853774631",
              price: "400.00",
              title: "36 / Black / Bamboo",
              newPrice: "400.00",
              inventoryQuantity: 10,
            },
          ],
          totalInventory: 36,
        },
      ],
      priceDisplayType: "SHOW_NEW_PRICE",
      startDate: "2025-04-13T09:41:40.905Z",
      endDate: null,
      createdAt: "2025-04-13T09:41:58.578Z",
      updatedAt: "2025-04-13T10:01:56.903Z",
    },
  ];

  const result = findB2BPricingSetting(
    currentCustomerTag,
    currentMarketHandle,
    currentProduct,
    b2bPriceSettings,
  );

  assert.deepEqual(result, null);
});

test("#6", () => {
  const currentCustomerTag = ["B2B", "VIP"];
  const currentMarketHandle = "vn";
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
  };
  const b2bPriceSettings = [
    {
      id: 9,
      shop: "longbd-dev.myshopify.com",
      status: true,
      name: "1",
      priority: 0,
      applyCustomerType: "CUSTOMER_TAGS",
      applyCustomerValue: ["B2B"],
      applyMarketsType: "ALL_MARKETS",
      applyMarketsValue: [],
      b2bPricingType: "PRICE_RULE",
      b2bPricingSetting: {
        first: "DECREASE",
        third: "0",
        second: "PERCENTAGE",
      },
      applyProductType: "SPECIFIC_PRODUCTS",
      applyProductValue: [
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
              newPrice: "100.00",
              inventoryQuantity: 6,
            },
            {
              id: "gid://shopify/ProductVariant/49880853709095",
              vid: "gid://shopify/ProductVariant/49880853709095",
              price: "200.00",
              title: "34 / Black / Bamboo",
              newPrice: "200.00",
              inventoryQuantity: 10,
            },
            {
              id: "gid://shopify/ProductVariant/49827531882791",
              vid: "gid://shopify/ProductVariant/49827531882791",
              price: "300.00",
              title: "36 / Black / Acrylic",
              newPrice: "300.00",
              inventoryQuantity: 10,
            },
            {
              id: "gid://shopify/ProductVariant/49880853774631",
              vid: "gid://shopify/ProductVariant/49880853774631",
              price: "400.00",
              title: "36 / Black / Bamboo",
              newPrice: "400.00",
              inventoryQuantity: 10,
            },
          ],
          totalInventory: 36,
        },
      ],
      priceDisplayType: "SHOW_NEW_PRICE",
      startDate: "2025-04-13T09:41:40.905Z",
      endDate: null,
      createdAt: "2025-04-13T09:41:58.578Z",
      updatedAt: "2025-04-13T10:09:20.539Z",
    },
  ];

  const result = findB2BPricingSetting(
    currentCustomerTag,
    currentMarketHandle,
    currentProduct,
    b2bPriceSettings,
  );

  assert.deepEqual(result, b2bPriceSettings[0]);
});

test("#7", () => {
  const currentCustomerTag = ["VIP"];
  const currentMarketHandle = "vn";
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
  };
  const b2bPriceSettings = [
    {
      id: 9,
      shop: "longbd-dev.myshopify.com",
      status: true,
      name: "1",
      priority: 0,
      applyCustomerType: "CUSTOMER_TAGS",
      applyCustomerValue: ["B2B"],
      applyMarketsType: "ALL_MARKETS",
      applyMarketsValue: [],
      b2bPricingType: "PRICE_RULE",
      b2bPricingSetting: {
        first: "DECREASE",
        third: "0",
        second: "PERCENTAGE",
      },
      applyProductType: "SPECIFIC_PRODUCTS",
      applyProductValue: [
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
              newPrice: "100.00",
              inventoryQuantity: 6,
            },
            {
              id: "gid://shopify/ProductVariant/49880853709095",
              vid: "gid://shopify/ProductVariant/49880853709095",
              price: "200.00",
              title: "34 / Black / Bamboo",
              newPrice: "200.00",
              inventoryQuantity: 10,
            },
            {
              id: "gid://shopify/ProductVariant/49827531882791",
              vid: "gid://shopify/ProductVariant/49827531882791",
              price: "300.00",
              title: "36 / Black / Acrylic",
              newPrice: "300.00",
              inventoryQuantity: 10,
            },
            {
              id: "gid://shopify/ProductVariant/49880853774631",
              vid: "gid://shopify/ProductVariant/49880853774631",
              price: "400.00",
              title: "36 / Black / Bamboo",
              newPrice: "400.00",
              inventoryQuantity: 10,
            },
          ],
          totalInventory: 36,
        },
      ],
      priceDisplayType: "SHOW_NEW_PRICE",
      startDate: "2025-04-13T09:41:40.905Z",
      endDate: null,
      createdAt: "2025-04-13T09:41:58.578Z",
      updatedAt: "2025-04-13T10:09:20.539Z",
    },
  ];

  const result = findB2BPricingSetting(
    currentCustomerTag,
    currentMarketHandle,
    currentProduct,
    b2bPriceSettings,
  );

  assert.deepEqual(result, null);
});

test("#8", () => {
  const currentCustomerTag = ["VIP"];
  const currentMarketHandle = "vn";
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
  };
  const b2bPriceSettings = [
    {
      id: 9,
      shop: "longbd-dev.myshopify.com",
      status: true,
      name: "1",
      priority: 0,
      applyCustomerType: "ALL_CUSTOMERS",
      applyCustomerValue: ["B2B"],
      applyMarketsType: "ALL_MARKETS",
      applyMarketsValue: [],
      b2bPricingType: "PRICE_RULE",
      b2bPricingSetting: {
        first: "DECREASE",
        third: "0",
        second: "PERCENTAGE",
      },
      applyProductType: "SPECIFIC_PRODUCTS",
      applyProductValue: [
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
              newPrice: "100.00",
              inventoryQuantity: 6,
            },
            {
              id: "gid://shopify/ProductVariant/49880853709095",
              vid: "gid://shopify/ProductVariant/49880853709095",
              price: "200.00",
              title: "34 / Black / Bamboo",
              newPrice: "200.00",
              inventoryQuantity: 10,
            },
            {
              id: "gid://shopify/ProductVariant/49827531882791",
              vid: "gid://shopify/ProductVariant/49827531882791",
              price: "300.00",
              title: "36 / Black / Acrylic",
              newPrice: "300.00",
              inventoryQuantity: 10,
            },
            {
              id: "gid://shopify/ProductVariant/49880853774631",
              vid: "gid://shopify/ProductVariant/49880853774631",
              price: "400.00",
              title: "36 / Black / Bamboo",
              newPrice: "400.00",
              inventoryQuantity: 10,
            },
          ],
          totalInventory: 36,
        },
      ],
      priceDisplayType: "SHOW_NEW_PRICE",
      startDate: "2025-04-13T09:41:40.905Z",
      endDate: null,
      createdAt: "2025-04-13T09:41:58.578Z",
      updatedAt: "2025-04-13T10:09:20.539Z",
    },
  ];

  const result = findB2BPricingSetting(
    currentCustomerTag,
    currentMarketHandle,
    currentProduct,
    b2bPriceSettings,
  );

  assert.deepEqual(result, b2bPriceSettings[0]);
});

test("#9", () => {
  const currentCustomerTag = ["VIP"];
  const currentMarketHandle = "vn";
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
      applyMarketsType: "SPECIFIC_MARKETS",
      applyMarketsValue: ["argentina", "vn"],
      b2bPricingType: "PRICE_RULE",
      b2bPricingSetting: {
        first: "DECREASE",
        third: "50",
        second: "PERCENTAGE",
      },
      applyProductType: "ALL_PRODUCTS",
      applyProductValue: [],
      priceDisplayType: "SHOW_NEW_PRICE",
      startDate: "2025-04-14T02:25:13.586Z",
      endDate: null,
      createdAt: "2025-04-14T02:30:10.762Z",
      updatedAt: "2025-04-14T02:30:10.762Z",
    },
  ];

  const result = findB2BPricingSetting(
    currentCustomerTag,
    currentMarketHandle,
    currentProduct,
    b2bPriceSettings,
  );

  assert.deepEqual(result, b2bPriceSettings[0]);
});

test("#10", () => {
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
      applyMarketsType: "SPECIFIC_MARKETS",
      applyMarketsValue: ["argentina", "vn"],
      b2bPricingType: "PRICE_RULE",
      b2bPricingSetting: {
        first: "DECREASE",
        third: "50",
        second: "PERCENTAGE",
      },
      applyProductType: "ALL_PRODUCTS",
      applyProductValue: [],
      priceDisplayType: "SHOW_NEW_PRICE",
      startDate: "2025-04-14T02:25:13.586Z",
      endDate: null,
      createdAt: "2025-04-14T02:30:10.762Z",
      updatedAt: "2025-04-14T02:30:10.762Z",
    },
  ];

  const result = findB2BPricingSetting(
    currentCustomerTag,
    currentMarketHandle,
    currentProduct,
    b2bPriceSettings,
  );

  assert.deepEqual(result, null);
});
test("#11: Specific collections", () => {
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
        third: "50",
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
      updatedAt: "2025-04-14T02:32:44.566Z",
    },
  ];

  const result = findB2BPricingSetting(
    currentCustomerTag,
    currentMarketHandle,
    currentProduct,
    b2bPriceSettings,
  );

  assert.deepEqual(result, b2bPriceSettings[0]);
});

test("current product is not in any collections setting", () => {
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
        third: "50",
        second: "PERCENTAGE",
      },
      applyProductType: "SPECIFIC_COLLECTIONS",
      applyProductValue: [
        {
          id: "gid://shopify/Collection/4875375414157",
          title: "Automated Collection",
          productsCount: 8,
        },
      ],
      priceDisplayType: "SHOW_NEW_PRICE",
      startDate: "2025-04-14T02:25:13.586Z",
      endDate: null,
      createdAt: "2025-04-14T02:30:10.762Z",
      updatedAt: "2025-04-14T02:32:44.566Z",
    },
  ];

  const result = findB2BPricingSetting(
    currentCustomerTag,
    currentMarketHandle,
    currentProduct,
    b2bPriceSettings,
  );

  assert.deepEqual(result, null);
});
test("specific product", () => {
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
        third: "50",
        second: "PERCENTAGE",
      },
      applyProductType: "SPECIFIC_PRODUCTS",
      applyProductValue: [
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
              newPrice: "50.00",
              inventoryQuantity: 6,
            },
            {
              id: "gid://shopify/ProductVariant/49880853709095",
              vid: "gid://shopify/ProductVariant/49880853709095",
              price: "200.00",
              title: "34 / Black / Bamboo",
              newPrice: "100.00",
              inventoryQuantity: 10,
            },
            {
              id: "gid://shopify/ProductVariant/49827531882791",
              vid: "gid://shopify/ProductVariant/49827531882791",
              price: "300.00",
              title: "36 / Black / Acrylic",
              newPrice: "150.00",
              inventoryQuantity: 10,
            },
            {
              id: "gid://shopify/ProductVariant/49880853774631",
              vid: "gid://shopify/ProductVariant/49880853774631",
              price: "400.00",
              title: "36 / Black / Bamboo",
              newPrice: "200.00",
              inventoryQuantity: 10,
            },
          ],
          totalInventory: 36,
        },
      ],
      priceDisplayType: "SHOW_NEW_PRICE",
      startDate: "2025-04-14T02:25:13.586Z",
      endDate: null,
      createdAt: "2025-04-14T02:30:10.762Z",
      updatedAt: "2025-04-14T02:51:15.273Z",
    },
  ];

  const result = findB2BPricingSetting(
    currentCustomerTag,
    currentMarketHandle,
    currentProduct,
    b2bPriceSettings,
  );

  assert.deepEqual(result, b2bPriceSettings[0]);
});
test("specific product #2", () => {
  const currentCustomerTag = ["VIP"];
  const currentMarketHandle = "non-exist";
  const currentProduct = {
    id: "gid://shopify/Product/96349544123271",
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
        third: "50",
        second: "PERCENTAGE",
      },
      applyProductType: "SPECIFIC_PRODUCTS",
      applyProductValue: [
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
              newPrice: "50.00",
              inventoryQuantity: 6,
            },
            {
              id: "gid://shopify/ProductVariant/49880853709095",
              vid: "gid://shopify/ProductVariant/49880853709095",
              price: "200.00",
              title: "34 / Black / Bamboo",
              newPrice: "100.00",
              inventoryQuantity: 10,
            },
            {
              id: "gid://shopify/ProductVariant/49827531882791",
              vid: "gid://shopify/ProductVariant/49827531882791",
              price: "300.00",
              title: "36 / Black / Acrylic",
              newPrice: "150.00",
              inventoryQuantity: 10,
            },
            {
              id: "gid://shopify/ProductVariant/49880853774631",
              vid: "gid://shopify/ProductVariant/49880853774631",
              price: "400.00",
              title: "36 / Black / Bamboo",
              newPrice: "200.00",
              inventoryQuantity: 10,
            },
          ],
          totalInventory: 36,
        },
      ],
      priceDisplayType: "SHOW_NEW_PRICE",
      startDate: "2025-04-14T02:25:13.586Z",
      endDate: null,
      createdAt: "2025-04-14T02:30:10.762Z",
      updatedAt: "2025-04-14T02:51:15.273Z",
    },
  ];

  const result = findB2BPricingSetting(
    currentCustomerTag,
    currentMarketHandle,
    currentProduct,
    b2bPriceSettings,
  );

  assert.deepEqual(result, null);
});
test("price list", () => {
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
              newPrice: "100.00",
              inventoryQuantity: 6,
            },
            {
              id: "gid://shopify/ProductVariant/49880853709095",
              vid: "gid://shopify/ProductVariant/49880853709095",
              price: "200.00",
              title: "34 / Black / Bamboo",
              newPrice: "200.00",
              inventoryQuantity: 10,
            },
            {
              id: "gid://shopify/ProductVariant/49827531882791",
              vid: "gid://shopify/ProductVariant/49827531882791",
              price: "300.00",
              title: "36 / Black / Acrylic",
              newPrice: "300.00",
              inventoryQuantity: 10,
            },
            {
              id: "gid://shopify/ProductVariant/49880853774631",
              vid: "gid://shopify/ProductVariant/49880853774631",
              price: "400.00",
              title: "36 / Black / Bamboo",
              newPrice: "400.00",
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
      updatedAt: "2025-04-14T02:57:55.020Z",
    },
  ];

  const result = findB2BPricingSetting(
    currentCustomerTag,
    currentMarketHandle,
    currentProduct,
    b2bPriceSettings,
  );

  assert.deepEqual(result, b2bPriceSettings[0]);
});
test("current product doesn't exist in price list", () => {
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
          id: "gid://shopify/Product/1",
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
              newPrice: "100.00",
              inventoryQuantity: 6,
            },
            {
              id: "gid://shopify/ProductVariant/49880853709095",
              vid: "gid://shopify/ProductVariant/49880853709095",
              price: "200.00",
              title: "34 / Black / Bamboo",
              newPrice: "200.00",
              inventoryQuantity: 10,
            },
            {
              id: "gid://shopify/ProductVariant/49827531882791",
              vid: "gid://shopify/ProductVariant/49827531882791",
              price: "300.00",
              title: "36 / Black / Acrylic",
              newPrice: "300.00",
              inventoryQuantity: 10,
            },
            {
              id: "gid://shopify/ProductVariant/49880853774631",
              vid: "gid://shopify/ProductVariant/49880853774631",
              price: "400.00",
              title: "36 / Black / Bamboo",
              newPrice: "400.00",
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
      updatedAt: "2025-04-14T02:57:55.020Z",
    },
  ];

  const result = findB2BPricingSetting(
    currentCustomerTag,
    currentMarketHandle,
    currentProduct,
    b2bPriceSettings,
  );

  assert.deepEqual(result, null);
});
test("start date is scheduled", () => {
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
      startDate: "2025-04-15T02:25:13.586Z",
      endDate: null,
      createdAt: "2025-04-14T02:30:10.762Z",
      updatedAt: "2025-04-14T03:08:02.321Z",
    },
  ];

  const result = findB2BPricingSetting(
    currentCustomerTag,
    currentMarketHandle,
    currentProduct,
    b2bPriceSettings,
  );

  assert.deepEqual(result, null);
});
test("missing start date & end date, status is true", () => {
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
      // startDate: "2025-04-15T02:25:13.586Z",
      // endDate: null,
      createdAt: "2025-04-14T02:30:10.762Z",
      updatedAt: "2025-04-14T03:08:02.321Z",
    },
  ];

  const result = findB2BPricingSetting(
    currentCustomerTag,
    currentMarketHandle,
    currentProduct,
    b2bPriceSettings,
  );

  assert.deepEqual(result, b2bPriceSettings[0]);
});
test("missing start date & end date, status is false", () => {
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
      status: false,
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
      // startDate: "2025-04-15T02:25:13.586Z",
      // endDate: null,
      createdAt: "2025-04-14T02:30:10.762Z",
      updatedAt: "2025-04-14T03:08:02.321Z",
    },
  ];

  const result = findB2BPricingSetting(
    currentCustomerTag,
    currentMarketHandle,
    currentProduct,
    b2bPriceSettings,
  );

  assert.deepEqual(result, null);
});
