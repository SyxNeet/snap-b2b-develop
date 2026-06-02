import type {
  CartInput,
  CartLinesDiscountsGenerateRunResult,
} from "../generated/api";
import {
  DiscountClass,
  OrderDiscountSelectionStrategy,
  ProductDiscountSelectionStrategy,
} from "../generated/api";

export function cartLinesDiscountsGenerateRun(
  input: CartInput,
): CartLinesDiscountsGenerateRunResult {
  if (!input.cart.lines.length) {
    return { operations: [] };
  }
  console.log("input ", JSON.stringify(input, null, 2));
  const hasProductDiscountClass = input.discount.discountClasses.includes(
    DiscountClass.Product,
  );
  const hasOrderDiscountClass = input.discount.discountClasses.includes(
    DiscountClass.Order,
  );
  console.log("hasProductDiscountClass", hasProductDiscountClass);
  console.log("hasOrderDiscountClass", hasOrderDiscountClass);

  if (!hasProductDiscountClass || !input.cart.attribute?.value) {
    return { operations: [] };
  }

  const b2bData = JSON.parse(input.cart.attribute.value);
  const variantMap = new Map();
  if (b2bData.variants) {
    for (const variant of b2bData.variants) {
      if (variant.id && variant.discountAmount > 0) {
        variantMap.set(variant.id.toString(), variant);
      }
    }
  }

  const candidates = [];
  const presentmentCurrencyRate = input.presentmentCurrencyRate || 1;
  let b2bAmountTotal = 0;
  console.log("variantMap", JSON.stringify(variantMap));
  // Process each cart line
  for (const line of input.cart.lines) {
    const merchandiseId = (line.merchandise as any)?.id?.split("/").pop();
    if (!merchandiseId) continue;
    const currentVariant = variantMap.get(merchandiseId);
    if (!currentVariant) continue;
    // Calculate discount value with simplified logic
    const discountType = currentVariant.discountType;
    const discountValue = currentVariant.discountValue;
    let value: any;

    if (discountType && discountValue) {
      if (discountType === "PERCENTAGE") {
        value = {
          percentage: {
            value: +discountValue,
          },
        };
        b2bAmountTotal +=
          (Number(line.cost?.totalAmount?.amount ?? 0) *
            Number(discountValue)) /
          100;
      } else if (discountType === "AMOUNT") {
        value = {
          fixedAmount: {
            amount: +discountValue * line.quantity * presentmentCurrencyRate,
          },
        };
        b2bAmountTotal +=
          +discountValue * line.quantity * presentmentCurrencyRate;
      }
    } else {
      // Fallback to discountAmount
      value = {
        fixedAmount: {
          amount:
            currentVariant.discountAmount *
            line.quantity *
            presentmentCurrencyRate,
        },
      };
      b2bAmountTotal +=
        currentVariant.discountAmount * line.quantity * presentmentCurrencyRate;
    }

    candidates.push({
      message: currentVariant.message,
      targets: [
        {
          cartLine: {
            id: line.id,
          },
        },
      ],
      value,
    });
  }
  console.log("candidates", JSON.stringify(candidates));

  // Tax exemption: apply as a single order-level discount instead of per cart line
  const hasTaxExemptDiscount =
    !!b2bData.taxExemption &&
    (b2bData.taxExemption.shouldApplyDiscount ?? true);
  const globalVatRatePercent = Number(
    b2bData.taxExemption?.vatRatePercent ?? 0,
  );

  let orderTaxDiscountTotal = 0;
  if (
    hasTaxExemptDiscount &&
    hasOrderDiscountClass &&
    globalVatRatePercent > 0
  ) {
    for (const line of input.cart.lines) {
      const lineAny = line as any;
      const lineTotalAmount = Number(lineAny.cost?.totalAmount?.amount ?? 0);
      if (!lineTotalAmount) continue;

      const merchandiseId = (line.merchandise as any)?.id?.split("/").pop();
      if (!merchandiseId) continue;

      const currentVariant = variantMap.get(merchandiseId);
      // Per-line B2B discount amount for correct taxable base
      let b2bAmountThisLine = 0;
      if (currentVariant) {
        const discountType = currentVariant.discountType;
        const discountValue = currentVariant.discountValue;
        if (discountType && discountValue) {
          if (discountType === "PERCENTAGE") {
            b2bAmountThisLine = (lineTotalAmount * Number(discountValue)) / 100;
          } else if (discountType === "AMOUNT") {
            b2bAmountThisLine =
              +discountValue * line.quantity * presentmentCurrencyRate;
          }
        } else {
          b2bAmountThisLine =
            currentVariant.discountAmount *
            line.quantity *
            presentmentCurrencyRate;
        }
      }
      const amountAfterB2B = Math.max(0, lineTotalAmount - b2bAmountThisLine);
      const lineTaxDiscount =
        amountAfterB2B - amountAfterB2B / (1 + globalVatRatePercent);
      if (lineTaxDiscount > 0) {
        orderTaxDiscountTotal += lineTaxDiscount;
      }
    }
  }

  // Build operations: product discounts (B2B per line) and optionally order discount (tax exempt)
  const operations: CartLinesDiscountsGenerateRunResult["operations"] = [];

  if (candidates.length > 0) {
    operations.push({
      productDiscountsAdd: {
        candidates,
        selectionStrategy: ProductDiscountSelectionStrategy.All,
      },
    });
  }

  if (hasOrderDiscountClass && orderTaxDiscountTotal > 0) {
    operations.push({
      orderDiscountsAdd: {
        candidates: [
          {
            message: b2bData?.messageTaxExempt,
            targets: [
              {
                orderSubtotal: {
                  excludedCartLineIds: [],
                },
              },
            ],
            value: {
              fixedAmount: {
                amount: orderTaxDiscountTotal,
              },
            },
          },
        ],
        selectionStrategy: OrderDiscountSelectionStrategy.First,
      },
    });
  }

  if (operations.length === 0) {
    return { operations: [] };
  }

  console.log("candidates final", JSON.stringify(candidates));
  return { operations };
}
