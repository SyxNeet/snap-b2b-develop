import { expect, test } from "vitest";
import { getMatchingB2BPricingConfig } from "../src/utils/utils";

test("Case 1", () => {
  expect(
    getMatchingB2BPricingConfig(
      9227038228797,
      [484433232189],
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
  ).toEqual({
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
  });
});

test("Case 2", () => {
  expect(
    getMatchingB2BPricingConfig(
      123,
      [484433232189],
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
  ).toEqual({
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
  });
});

test("Case 3", () => {
  expect(
    getMatchingB2BPricingConfig(
      123,
      [123],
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
          priority: 10,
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
  ).toEqual({
    status: true,
    name: "1",
    priority: 10,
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
  });
});

test("Case 4", () => {
  expect(
    getMatchingB2BPricingConfig(
      123,
      [484433232189, 123],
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
          priority: 2,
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
          priority: 1,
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
  ).toEqual({
    status: true,
    name: "3",
    priority: 1,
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
  });
});

test("Case 5", () => {
  expect(
    getMatchingB2BPricingConfig(
      123,
      [123, 123],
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
          priority: 2,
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
          priority: 1,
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
  ).toEqual({
    status: true,
    name: "1",
    priority: 2,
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
  });
});

test("Case 6", () => {
  expect(
    getMatchingB2BPricingConfig(
      123,
      [123, 123],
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
          name: "3",
          priority: 1,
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
  ).toBeNull();
});

test("Case 7", () => {
  expect(
    getMatchingB2BPricingConfig(
      9227038392637,
      [123, 123],
      [
        {
          status: true,
          name: "1",
          priority: 0,
          applyCustomerType: "ALL_CUSTOMERS",
          applyCustomerValue: [],
          applyMarketsType: "ALL_MARKETS",
          applyMarketsValue: [],
          b2bPricingType: "PRICE_LIST",
          b2bPricingSetting: [
            {
              productId: 9227038392637,
              variants: [
                {
                  variantId: 48258011562301,
                  b2bPrice: "1",
                },
                {
                  variantId: 48258011595069,
                  b2bPrice: "2",
                },
                {
                  variantId: 48258011627837,
                  b2bPrice: "3",
                },
                {
                  variantId: 48258011660605,
                  b2bPrice: "4",
                },
              ],
            },
            {
              productId: 9227038228797,
              variants: [
                {
                  variantId: 48258011365693,
                  b2bPrice: "5",
                },
              ],
            },
          ],
          applyProductType: "ALL_PRODUCTS",
          applyProductValue: [],
          priceDisplayType: "SHOW_NEW_PRICE",
        },
        {
          status: true,
          name: "2",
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
      ],
    ),
  ).toEqual({
    status: true,
    name: "1",
    priority: 0,
    applyCustomerType: "ALL_CUSTOMERS",
    applyCustomerValue: [],
    applyMarketsType: "ALL_MARKETS",
    applyMarketsValue: [],
    b2bPricingType: "PRICE_LIST",
    b2bPricingSetting: [
      {
        productId: 9227038392637,
        variants: [
          {
            variantId: 48258011562301,
            b2bPrice: "1",
          },
          {
            variantId: 48258011595069,
            b2bPrice: "2",
          },
          {
            variantId: 48258011627837,
            b2bPrice: "3",
          },
          {
            variantId: 48258011660605,
            b2bPrice: "4",
          },
        ],
      },
      {
        productId: 9227038228797,
        variants: [
          {
            variantId: 48258011365693,
            b2bPrice: "5",
          },
        ],
      },
    ],
    applyProductType: "ALL_PRODUCTS",
    applyProductValue: [],
    priceDisplayType: "SHOW_NEW_PRICE",
  });
});

test("Case 8", () => {
  expect(
    getMatchingB2BPricingConfig(
      123,
      [123, 123],
      [
        {
          status: true,
          name: "1",
          priority: 0,
          applyCustomerType: "ALL_CUSTOMERS",
          applyCustomerValue: [],
          applyMarketsType: "ALL_MARKETS",
          applyMarketsValue: [],
          b2bPricingType: "PRICE_LIST",
          b2bPricingSetting: [
            {
              productId: 9227038392637,
              variants: [
                {
                  variantId: 48258011562301,
                  b2bPrice: "1",
                },
                {
                  variantId: 48258011595069,
                  b2bPrice: "2",
                },
                {
                  variantId: 48258011627837,
                  b2bPrice: "3",
                },
                {
                  variantId: 48258011660605,
                  b2bPrice: "4",
                },
              ],
            },
            {
              productId: 9227038228797,
              variants: [
                {
                  variantId: 48258011365693,
                  b2bPrice: "5",
                },
              ],
            },
          ],
          applyProductType: "ALL_PRODUCTS",
          applyProductValue: [],
          priceDisplayType: "SHOW_NEW_PRICE",
        },
        {
          status: true,
          name: "2",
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
      ],
    ),
  ).toEqual({
    status: true,
    name: "2",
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
  });
});
