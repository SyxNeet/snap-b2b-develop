import {
  BlockStack,
  Box,
  Button,
  // EmptyState,
  Icon,
  InlineGrid,
  Modal,
  TextField,
} from "@shopify/polaris";
import { SearchIcon } from "@shopify/polaris-icons";
import { useCallback, useState } from "react";
import { useFormContext } from "react-hook-form";
import type { ProductResourcePicker } from "~/utils/interfaces/setting-b2b-pricing";
import { FilterSpecificProduct } from "./FilterSpecificProduct";
import { IndexTableSpecificProductSelected } from "./IndexTableSpecificProductSelected";

interface Props {}

export function SearchSpecificProductB2BPricing(props: Props) {
  const { watch, setValue, clearErrors, register } = useFormContext<{
    b2bPriceListValue: ProductResourcePicker[];
    b2bPricingType: string;
    b2bPriceRuleValue: {
      first: string;
      second: string;
      third: string;
    };
  }>();

  const watchB2BPriceListValue = watch("b2bPriceListValue");
  const watchB2BPricingType = watch("b2bPricingType");
  const watchB2BPriceRuleValue = watch("b2bPriceRuleValue");

  const [textFieldValue, setTextFieldValue] = useState("");
  const handleSearchChange = useCallback(
    (value: string) => setTextFieldValue(value),
    [],
  );

  const handleClearButtonClick = useCallback(() => setTextFieldValue(""), []);

  const [isOpenModal, setIsOpenModal] = useState(true);
  const [loading, setLoading] = useState(true);

  const handleBrowseProducts = async () => {
    // setIsOpenModal(!isOpenModal);

    const selectionIds = watchB2BPriceListValue.map((item) => ({
      id: item.id,
      variants: item.variants.map((variant) => ({ id: variant.id })),
    }));

    const selectedResource = await shopify.resourcePicker({
      type: "product",
      multiple: true,
      selectionIds: selectionIds,
    });

    if (selectedResource) {
      const selectedArr = watchB2BPriceListValue.map((item) => {
        return {
          id: item.id,
          pid: item.id,
          title: item.title,
          totalInventory: item.totalInventory,
          images: item.images,
          status: item.status,
          variants: item.variants.map((variant) => {
            let newPrice = variant.newPrice ?? variant.price;

            return {
              id: variant.id,
              vid: variant.id,
              title: variant.title,
              inventoryQuantity: variant.inventoryQuantity,
              price: variant.price,
              newPrice: newPrice,
            };
          }),
        };
      });

      const newSelectedArr = selectedResource.map((item: any) => {
        return {
          id: item.id,
          pid: item.id,
          title: item.title,
          totalInventory: item.totalInventory,
          images: item.images,
          status: item.status,
          variants: item.variants.map((variant: any) => {
            const originalPrice = variant.price ?? "0";
            let newPrice = originalPrice;

            if (watchB2BPricingType === "PRICE_RULE") {
              const ruleFirst = watchB2BPriceRuleValue.first;
              const ruleSecond = watchB2BPriceRuleValue.second;
              const ruleThird = parseFloat(watchB2BPriceRuleValue.third);

              if (ruleFirst === "DECREASE") {
                if (ruleSecond === "PERCENTAGE") {
                  newPrice = (
                    parseFloat(originalPrice) -
                    (parseFloat(originalPrice) * ruleThird) / 100
                  ).toFixed(2);
                } else {
                  newPrice = (parseFloat(originalPrice) - ruleThird).toFixed(2);
                }
              } else {
                if (ruleSecond === "PERCENTAGE") {
                  newPrice = (
                    parseFloat(originalPrice) +
                    (parseFloat(originalPrice) * ruleThird) / 100
                  ).toFixed(2);
                } else {
                  newPrice = (parseFloat(originalPrice) + ruleThird).toFixed(2);
                }
              }

              if (parseFloat(newPrice) < 0) {
                newPrice = "0";
              }
            } else {
              newPrice = variant.price ?? "0";
            }
            return {
              id: variant.id,
              vid: variant.id,
              title: variant.title,
              inventoryQuantity: variant.inventoryQuantity,
              price: variant.price,
              newPrice: newPrice,
            };
          }),
        };
      });

      const newArr = mergeArrays(selectedArr, newSelectedArr);

      setValue("b2bPriceListValue", newArr as any, {
        shouldDirty: true,
      });
      clearErrors("b2bPriceListValue");
    }

    // Get product from API
    // try {
    //   const urlSearchParams = new URLSearchParams();
    //   urlSearchParams.append("search", "product");
    //   urlSearchParams.append("limit", "10");
    //   urlSearchParams.append("page", "1");
    //   const response = await fetch(
    //     "/api/products?" + urlSearchParams.toString(),
    //   );

    //   const data = await response.json();

    //   setLoading(false);
    // } catch (error) {}
  };

  return (
    <Box paddingBlockStart="200">
      <BlockStack gap="200" key={1}>
        {/* Search Specific Product */}
        {/* <div
          className="transition-transform duration-300"
          onClick={handleModalChange}
        >
          <TextField
            label=""
            value={textFieldValue}
            placeholder="Search product"
            onChange={handleSearchChange}
            prefix={<Icon source={SearchIcon} tone="base" />}
            clearButton
            onClearButtonClick={handleClearButtonClick}
            autoComplete="off"
          />
        </div> */}
        <InlineGrid
          columns={{
            sm: "4fr 0.65fr",
          }}
          gap="200"
        >
          <div ref={register("b2bPriceListValue").ref}>
            <TextField
              label=""
              value={textFieldValue}
              placeholder="Search product"
              onChange={handleSearchChange}
              prefix={<Icon source={SearchIcon} tone="base" />}
              clearButton
              onClearButtonClick={handleClearButtonClick}
              autoComplete="off"
            />
          </div>
          <Button onClick={handleBrowseProducts}>Browse</Button>
        </InlineGrid>

        <IndexTableSpecificProductSelected
          searchProductValue={textFieldValue}
        />

        {/* <IndexTableSpecificCollectionSelected
          searchProductValue={textFieldValue}
        /> */}
        {/* <ProductForm /> */}

        {/* <NestedTable /> */}

        {/* <EmptyStateSearchProduct /> */}
      </BlockStack>

      {/* Modal - Search Specific Product with Filter */}
      <Modal
        loading={loading}
        open={!isOpenModal}
        onClose={handleBrowseProducts}
        title="Select products"
        primaryAction={{
          content: "Add",
          onAction: handleBrowseProducts,
        }}
        secondaryActions={[
          {
            content: "Cancel",
            onAction: handleBrowseProducts,
          },
        ]}
      >
        <FilterSpecificProduct />

        {/* <EmptyState
          heading="There is no product with this tag"
          image="/svg/products-empty-state.svg"
        >
          <p>Please choose another tag or go to Products to set up tag.</p>
        </EmptyState> */}

        {/* <NestedRowsTableFilterSpecificProduct
          products={props.b2bProductPriceList}
        /> */}
      </Modal>
    </Box>
  );
}

// function EmptyStateSearchProduct() {
//   return (
//     <EmptyState
//       heading="No products added"
//       image="/svg/products-empty-state.svg"
//     >
//       <p>Before you open your store, first you need some products.</p>
//     </EmptyState>
//   );
// }

function mergeArrays(
  selectedArray: {
    id: string;
    title: string;
    totalInventory: number;
    images: any[];
    status?: string;
    variants: {
      id: string;
      title: string;
      inventoryQuantity: number;
      price: string;
    }[];
  }[],
  newSelectedArray: any[],
) {
  const merged: {
    id: string;
    title: string;
    totalInventory: number;
    images: any[];
    status?: string;
    variants: {
      id: string;
      title: string;
      inventoryQuantity: number;
      price: string;
    }[];
  }[] = [];

  // Create a map of selectedArray for quick lookup
  const selectedMap = new Map(selectedArray.map((item) => [item.id, item]));

  newSelectedArray.forEach((newItem) => {
    const selectedItem = selectedMap.get(newItem.id);

    if (selectedItem) {
      const variantMap = new Map(
        selectedItem.variants.map((variant) => [variant.id, variant]),
      );
      const mergedVariants = newItem.variants.map(
        (variant: any) => variantMap.get(variant.id) || variant,
      );

      merged.push({
        ...newItem,
        variants: mergedVariants,
      });
    } else {
      merged.push(newItem);
    }
  });

  return merged;
}
