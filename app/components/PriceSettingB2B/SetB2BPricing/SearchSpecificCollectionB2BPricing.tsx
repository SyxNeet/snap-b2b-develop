import {
  BlockStack,
  Box,
  Button,
  Icon,
  InlineGrid,
  TextField,
} from "@shopify/polaris";
import { SearchIcon } from "@shopify/polaris-icons";
import { useCallback, useState } from "react";
import { useFormContext } from "react-hook-form";
import type { ProductResourcePicker } from "~/utils/interfaces/setting-b2b-pricing";
import { IndexTableSpecificCollectionSelected } from "./IndexTableSpecificCollectionSelected";

interface Props {}

export function SearchSpecificCollectionB2BPricing(props: Props) {
  const { watch, setValue, register, clearErrors } = useFormContext<{
    b2bPriceListValue: ProductResourcePicker[];
    b2bPricingType: string;
    b2bPriceRuleValue: {
      first: string;
      second: string;
      third: string;
    };
    applyToCollectionList: Array<{
      id: string;
      title: string;
      [key: string]: any;
    }>;
  }>();

  const watchApplyToCollectionList = watch("applyToCollectionList");

  const [textFieldValue, setTextFieldValue] = useState("");
  const handleSearchChange = useCallback(
    (value: string) => setTextFieldValue(value),
    [],
  );

  const handleClearButtonClick = useCallback(() => setTextFieldValue(""), []);

  const handleBrowse = async () => {
    // setIsOpenModal(!isOpenModal);

    const selectionIds = watchApplyToCollectionList.map((item) => ({
      id: item.id,
    }));

    const selectedResource = await shopify.resourcePicker({
      type: "collection",
      multiple: true,
      selectionIds,
    });

    if (selectedResource) {
      const selectedCollection = selectedResource.map(
        ({ id, title, image, productsCount }) => ({
          id,
          title,
          image,
          productsCount,
        }),
      );

      setValue("applyToCollectionList", selectedCollection, {
        shouldDirty: true,
      });
      clearErrors("applyToCollectionList");
    }
  };

  return (
    <Box paddingBlockStart="200">
      <BlockStack gap="200" key={1}>
        <InlineGrid
          columns={{
            sm: "4fr 0.65fr",
          }}
          gap="200"
        >
          <div ref={register("applyToCollectionList").ref}>
            <TextField
              label=""
              value={textFieldValue}
              placeholder="Search collection"
              onChange={handleSearchChange}
              prefix={<Icon source={SearchIcon} tone="base" />}
              clearButton
              onClearButtonClick={handleClearButtonClick}
              autoComplete="off"
            />
          </div>
          <Button onClick={handleBrowse}>Browse</Button>
        </InlineGrid>

        <IndexTableSpecificCollectionSelected searchValue={textFieldValue} />
      </BlockStack>
    </Box>
  );
}
