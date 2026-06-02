import {
  BlockStack,
  Button,
  InlineError,
  LegacyStack,
  Tag,
} from "@shopify/polaris";
import { Controller, useFormContext } from "react-hook-form";

export const RenderResourcePicker = ({
  isSelected,
  name,
}: {
  isSelected: boolean;
  name: string;
}) => {
  const {
    setValue,
    clearErrors,
    watch,
    control,
    formState: { errors },
  } = useFormContext();
  const specificData = watch(`applyProducts.${name}`);
  const specificIds = specificData?.map((item: any) => {
    return {
      id: item.id,
    };
  });
  const handleAddCollections = async () => {
    const selected = await shopify.resourcePicker({
      type: `${name === "productSpecific" ? "product" : "collection"}`,
      action: "select",
      multiple: true,
      filter: {
        variants: false,
        draft: false,
        archived: false,
        hidden: false,
      },
      selectionIds: specificIds,
    });
    if (selected && selected.length > 0) {
      const selectedData = selected?.map((item: any) => ({
        title: item.title,
        id: item.id,
      }));
      setValue(`applyProducts.${name}`, selectedData, {
        shouldDirty: true,
      });
      clearErrors(`applyProducts.${name}`);
    }
    return selected;
  };
  const elementTag = (item: { title: string; id: string }[]) => {
    return item.map((tag) => (
      <Controller
        key={tag.id}
        control={control}
        name={`applyProducts.${name}`}
        rules={{
          required: "Please select at least one collection",
        }}
        render={({ field }) => (
          <Tag
            onRemove={() => {
              field.onChange(
                field.value.filter(
                  (item: { title: string; id: string }) => item.id !== tag.id,
                ),
              );
            }}
          >
            <span className="text-balance">{tag.title}</span>
          </Tag>
        )}
      />
    ));
  };

  if (!isSelected) return null;

  return (
    <BlockStack gap="200">
      <div>
        <Button variant="primary" onClick={handleAddCollections}>
          Browse {name === "productSpecific" ? "products" : "collections"}
        </Button>
      </div>
      <LegacyStack spacing="tight">
        {specificData && elementTag(specificData)}
      </LegacyStack>
      {(errors.applyProducts as any)?.[name]?.message && (
        <InlineError
          message={(errors.applyProducts as any)?.[name]?.message}
          fieldID="apply-specific-products"
        />
      )}
    </BlockStack>
  );
};
