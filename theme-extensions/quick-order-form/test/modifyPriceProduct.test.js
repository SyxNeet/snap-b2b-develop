import { expect, test } from "vitest";
import { modifyPriceProducts } from "../src/utils/utils";

test("Không có b2b pricing setting", () => {
  expect(
    modifyPriceProducts(
      [
        {
          cursor:
            "eyJsYXN0X2lkIjo5MjI3MDM4MjI4Nzk3LCJsYXN0X3ZhbHVlIjo5MjI3MDM4MjI4Nzk3fQ==",
          node: {
            id: "gid://shopify/Product/9227038228797",
            handle: "the-videographer-snowboard",
            title: "The Videographer Snowboard",
            collections: {
              nodes: [
                {
                  id: "gid://shopify/Collection/484433264957",
                },
              ],
            },
            featuredImage: {
              url: "https://cdn.shopify.com/s/files/1/0867/6651/8589/files/Main.jpg.webp?v=1712310376",
            },
            priceRange: {
              minVariantPrice: {
                amount: "100.0",
                currencyCode: "USD",
              },
              maxVariantPrice: {
                amount: "100.0",
                currencyCode: "USD",
              },
            },
            variants: {
              nodes: [
                {
                  id: "gid://shopify/ProductVariant/48258011365693",
                  sku: "",
                  title: "Default Title",
                  price: {
                    amount: "100.0",
                    currencyCode: "USD",
                  },
                  image: {
                    url: "https://cdn.shopify.com/s/files/1/0867/6651/8589/files/Main.jpg?v=1712310376",
                  },
                },
              ],
            },
            totalInventory: 50,
          },
        },
      ],
      [],
    ),
  ).toEqual([
    {
      cursor:
        "eyJsYXN0X2lkIjo5MjI3MDM4MjI4Nzk3LCJsYXN0X3ZhbHVlIjo5MjI3MDM4MjI4Nzk3fQ==",
      node: {
        id: "gid://shopify/Product/9227038228797",
        handle: "the-videographer-snowboard",
        title: "The Videographer Snowboard",
        collections: {
          nodes: [
            {
              id: "gid://shopify/Collection/484433264957",
            },
          ],
        },
        featuredImage: {
          url: "https://cdn.shopify.com/s/files/1/0867/6651/8589/files/Main.jpg.webp?v=1712310376",
        },
        priceRange: {
          minVariantPrice: {
            amount: "100.0",
            currencyCode: "USD",
          },
          maxVariantPrice: {
            amount: "100.0",
            currencyCode: "USD",
          },
        },
        variants: {
          nodes: [
            {
              id: "gid://shopify/ProductVariant/48258011365693",
              sku: "",
              title: "Default Title",
              price: {
                amount: "100.0",
                currencyCode: "USD",
              },
              image: {
                url: "https://cdn.shopify.com/s/files/1/0867/6651/8589/files/Main.jpg?v=1712310376",
              },
            },
          ],
        },
        totalInventory: 50,
      },
    },
  ]);
});

test("Có một b2bPrice setting, giảm giá All product", () => {
  expect(
    modifyPriceProducts(
      [
        {
          cursor:
            "eyJsYXN0X2lkIjo5MjI3MDM4MjI4Nzk3LCJsYXN0X3ZhbHVlIjo5MjI3MDM4MjI4Nzk3fQ==",
          node: {
            id: "gid://shopify/Product/9227038228797",
            handle: "the-videographer-snowboard",
            title: "The Videographer Snowboard",
            collections: {
              nodes: [
                {
                  id: "gid://shopify/Collection/484433264957",
                },
              ],
            },
            featuredImage: {
              url: "https://cdn.shopify.com/s/files/1/0867/6651/8589/files/Main.jpg.webp?v=1712310376",
            },
            priceRange: {
              minVariantPrice: {
                amount: "100.0",
                currencyCode: "USD",
              },
              maxVariantPrice: {
                amount: "100.0",
                currencyCode: "USD",
              },
            },
            variants: {
              nodes: [
                {
                  id: "gid://shopify/ProductVariant/48258011365693",
                  sku: "",
                  title: "Default Title",
                  price: {
                    amount: "100.0",
                    currencyCode: "USD",
                  },
                  image: {
                    url: "https://cdn.shopify.com/s/files/1/0867/6651/8589/files/Main.jpg?v=1712310376",
                  },
                },
              ],
            },
            totalInventory: 50,
          },
        },
      ],
      [
        {
          status: true,
          name: "1",
          priority: 1,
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
          applyProductType: "ALL_PRODUCTS",
          applyProductValue: [],
          priceDisplayType: "SHOW_NEW_PRICE",
        },
      ],
    ),
  ).toEqual([
    {
      cursor:
        "eyJsYXN0X2lkIjo5MjI3MDM4MjI4Nzk3LCJsYXN0X3ZhbHVlIjo5MjI3MDM4MjI4Nzk3fQ==",
      node: {
        id: "gid://shopify/Product/9227038228797",
        handle: "the-videographer-snowboard",
        title: "The Videographer Snowboard",
        collections: {
          nodes: [
            {
              id: "gid://shopify/Collection/484433264957",
            },
          ],
        },
        featuredImage: {
          url: "https://cdn.shopify.com/s/files/1/0867/6651/8589/files/Main.jpg.webp?v=1712310376",
        },
        priceRange: {
          minVariantPrice: {
            amount: "100.0",
            currencyCode: "USD",
          },
          maxVariantPrice: {
            amount: "100.0",
            currencyCode: "USD",
          },
        },
        variants: {
          nodes: [
            {
              id: "gid://shopify/ProductVariant/48258011365693",
              sku: "",
              title: "Default Title",
              price: {
                amount: "50.00",
                currencyCode: "USD",
              },
              image: {
                url: "https://cdn.shopify.com/s/files/1/0867/6651/8589/files/Main.jpg?v=1712310376",
              },
            },
          ],
        },
        totalInventory: 50,
      },
    },
  ]);
});

test("Có 3 b2bPrice setting", () => {
  expect(
    modifyPriceProducts(
      [
        {
          cursor:
            "eyJsYXN0X2lkIjo5MjI3MDM4MjI4Nzk3LCJsYXN0X3ZhbHVlIjo5MjI3MDM4MjI4Nzk3fQ==",
          node: {
            id: "gid://shopify/Product/9227038228797",
            handle: "the-videographer-snowboard",
            title: "The Videographer Snowboard",
            collections: {
              nodes: [
                {
                  id: "gid://shopify/Collection/484433264957",
                },
              ],
            },
            featuredImage: {
              url: "https://cdn.shopify.com/s/files/1/0867/6651/8589/files/Main.jpg.webp?v=1712310376",
            },
            priceRange: {
              minVariantPrice: {
                amount: "100.0",
                currencyCode: "USD",
              },
              maxVariantPrice: {
                amount: "100.0",
                currencyCode: "USD",
              },
            },
            variants: {
              nodes: [
                {
                  id: "gid://shopify/ProductVariant/48258011365693",
                  sku: "",
                  title: "Default Title",
                  price: {
                    amount: "100.0",
                    currencyCode: "USD",
                  },
                  image: {
                    url: "https://cdn.shopify.com/s/files/1/0867/6651/8589/files/Main.jpg?v=1712310376",
                  },
                },
              ],
            },
            totalInventory: 50,
          },
        },
        {
          cursor:
            "eyJsYXN0X2lkIjo5MjI3MDM4MjI4Nzk3LCJsYXN0X3ZhbHVlIjo5MjI3MDM4MjI4Nzk3fQ==",
          node: {
            id: "gid://shopify/Product/1",
            handle: "the-videographer-snowboard",
            title: "The Videographer Snowboard",
            collections: {
              nodes: [
                {
                  id: "gid://shopify/Collection/484433264957",
                },
              ],
            },
            featuredImage: {
              url: "https://cdn.shopify.com/s/files/1/0867/6651/8589/files/Main.jpg.webp?v=1712310376",
            },
            priceRange: {
              minVariantPrice: {
                amount: "100.0",
                currencyCode: "USD",
              },
              maxVariantPrice: {
                amount: "100.0",
                currencyCode: "USD",
              },
            },
            variants: {
              nodes: [
                {
                  id: "gid://shopify/ProductVariant/1",
                  sku: "",
                  title: "Default Title",
                  price: {
                    amount: "100.0",
                    currencyCode: "USD",
                  },
                  image: {
                    url: "https://cdn.shopify.com/s/files/1/0867/6651/8589/files/Main.jpg?v=1712310376",
                  },
                },
              ],
            },
            totalInventory: 50,
          },
        },
      ],
      [
        {
          status: true,
          name: "2",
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
              productId: 9227038228797,
              variants: [
                {
                  variantId: 48258011365693,
                },
              ],
            },
          ],
          priceDisplayType: "SHOW_NEW_PRICE",
        },
        {
          status: true,
          name: "1",
          priority: 1,
          applyCustomerType: "ALL_CUSTOMERS",
          applyCustomerValue: [],
          applyMarketsType: "ALL_MARKETS",
          applyMarketsValue: [],
          b2bPricingType: "PRICE_RULE",
          b2bPricingSetting: {
            first: "DECREASE",
            third: "100",
            second: "PERCENTAGE",
          },
          applyProductType: "ALL_PRODUCTS",
          applyProductValue: [],
          priceDisplayType: "SHOW_NEW_PRICE",
        },
        {
          status: true,
          name: "3",
          priority: 2,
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
          applyProductType: "SPECIFIC_COLLECTIONS",
          applyProductValue: [484433232189],
          priceDisplayType: "SHOW_NEW_PRICE",
        },
      ],
    ),
  ).toEqual([
    {
      cursor:
        "eyJsYXN0X2lkIjo5MjI3MDM4MjI4Nzk3LCJsYXN0X3ZhbHVlIjo5MjI3MDM4MjI4Nzk3fQ==",
      node: {
        id: "gid://shopify/Product/9227038228797",
        handle: "the-videographer-snowboard",
        title: "The Videographer Snowboard",
        collections: {
          nodes: [
            {
              id: "gid://shopify/Collection/484433264957",
            },
          ],
        },
        featuredImage: {
          url: "https://cdn.shopify.com/s/files/1/0867/6651/8589/files/Main.jpg.webp?v=1712310376",
        },
        priceRange: {
          minVariantPrice: {
            amount: "100.0",
            currencyCode: "USD",
          },
          maxVariantPrice: {
            amount: "100.0",
            currencyCode: "USD",
          },
        },
        variants: {
          nodes: [
            {
              id: "gid://shopify/ProductVariant/48258011365693",
              sku: "",
              title: "Default Title",
              price: {
                amount: "50.00",
                currencyCode: "USD",
              },
              image: {
                url: "https://cdn.shopify.com/s/files/1/0867/6651/8589/files/Main.jpg?v=1712310376",
              },
            },
          ],
        },
        totalInventory: 50,
      },
    },
    {
      cursor:
        "eyJsYXN0X2lkIjo5MjI3MDM4MjI4Nzk3LCJsYXN0X3ZhbHVlIjo5MjI3MDM4MjI4Nzk3fQ==",
      node: {
        id: "gid://shopify/Product/1",
        handle: "the-videographer-snowboard",
        title: "The Videographer Snowboard",
        collections: {
          nodes: [
            {
              id: "gid://shopify/Collection/484433264957",
            },
          ],
        },
        featuredImage: {
          url: "https://cdn.shopify.com/s/files/1/0867/6651/8589/files/Main.jpg.webp?v=1712310376",
        },
        priceRange: {
          minVariantPrice: {
            amount: "100.0",
            currencyCode: "USD",
          },
          maxVariantPrice: {
            amount: "100.0",
            currencyCode: "USD",
          },
        },
        variants: {
          nodes: [
            {
              id: "gid://shopify/ProductVariant/1",
              sku: "",
              title: "Default Title",
              price: {
                amount: "0.00",
                currencyCode: "USD",
              },
              image: {
                url: "https://cdn.shopify.com/s/files/1/0867/6651/8589/files/Main.jpg?v=1712310376",
              },
            },
          ],
        },
        totalInventory: 50,
      },
    },
  ]);
});
