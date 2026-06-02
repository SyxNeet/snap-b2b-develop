import {
  Avatar,
  Badge,
  Box,
  Button,
  Card,
  EmptyState,
  IndexTable,
  InlineError,
  InlineStack,
  Text,
  TextField,
} from "@shopify/polaris";
import { XSmallIcon } from "@shopify/polaris-icons";
import { Fragment, useEffect, useState } from "react";
import { Controller, useFieldArray, useFormContext } from "react-hook-form";
import type { ProductResourcePicker } from "~/utils/interfaces/setting-b2b-pricing";

interface Props {
  searchProductValue: string;
}

export function IndexTableSpecificProductSelected(props: Props) {
  const {
    control,
    watch,
    formState: { errors },
  } = useFormContext<{
    b2bPriceListValue: ProductResourcePicker[];
    b2bPricingType: string;
  }>();

  const { fields: productFields, remove: removeProduct } = useFieldArray({
    control,
    name: "b2bPriceListValue",
    rules: {
      validate: (value) => {
        if (value.length === 0) {
          return "Please select at least one product";
        }
        return true;
      },
    },
  });

  const watchB2BPriceListValue = watch("b2bPriceListValue");
  const watchB2BPricingType = watch("b2bPricingType");

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = productFields
    .filter((product) =>
      product.title
        .toLowerCase()
        .includes(props.searchProductValue.toLowerCase()),
    )
    .slice(indexOfFirstItem, indexOfLastItem);

  return (
    <>
      {errors.b2bPriceListValue && (
        <InlineError
          fieldID="productList"
          message={errors.b2bPriceListValue.root?.message || ""}
        />
      )}

      <Card padding="0" roundedAbove="xs">
        <IndexTable
          selectable={false}
          resourceName={{
            singular: "product",
            plural: "products",
          }}
          itemCount={watchB2BPriceListValue.length}
          headings={[
            { id: "column-header--title", title: "Product" },
            {
              id: "column-header--status",
              title: "Status",
            },
            {
              id: "column-header--price",
              title: "Price",
            },
            {
              alignment: "center",
              id: "column-header--new-price-edit",
              title: "New price",
            },
            {
              alignment: "end",
              id: "remove",
              title: "Action",
            },
          ]}
          pagination={{
            hasNext: indexOfLastItem < watchB2BPriceListValue.length,
            hasPrevious: indexOfFirstItem > 0,
            onNext: () => {
              setCurrentPage((currentPage) => currentPage + 1);
            },
            onPrevious: () => {
              setCurrentPage((currentPage) => currentPage - 1);
            },
          }}
          emptyState={
            <EmptyState
              heading="No products added"
              image="/svg/products-empty-state.svg"
            >
              <p>Add more products for wholesale selling.</p>
            </EmptyState>
          }
        >
          {currentItems.map((product, index) => {
            const productIndex = productFields.findIndex(
              (productField) => productField.id === product.id,
            );
            return (
              <Fragment key={product.id}>
                <IndexTable.Row
                  rowType="data"
                  id={`Parent-${index}`}
                  position={index}
                  accessibilityLabel={`Select all products which have title ${product.title}`}
                >
                  <IndexTable.Cell
                    scope="col"
                    id={`title-${product.id}`}
                    key={`title-${product.id}`}
                  >
                    <Box paddingBlock="150" width="300px">
                      <InlineStack gap="300" blockAlign="center" wrap={false}>
                        <div className="flex-shrink-0">
                          <Avatar
                            customer
                            size="xl"
                            name={product.title}
                            source={product.images?.[0]?.originalSrc}
                          />
                        </div>
                        <Text
                          variant="bodyMd"
                          as="p"
                          fontWeight="semibold"
                          truncate
                        >
                          {product.title}
                        </Text>
                      </InlineStack>
                    </Box>
                  </IndexTable.Cell>
                  <IndexTable.Cell id={`status-${product.id}`} key={`status-${product.id}`}>
                    <Box paddingBlock="150" minWidth="96px">
                      <ProductStatusBadge status={product.status} />
                    </Box>
                  </IndexTable.Cell>
                  <IndexTable.Cell
                    scope="col"
                    id={`price-${product.id}`}
                    key={`price-${product.id}`}
                  >
                    <Box paddingBlock="150"></Box>
                  </IndexTable.Cell>
                  <IndexTable.Cell
                    key={`edit-price-${product.id}`}
                  ></IndexTable.Cell>
                  <IndexTable.Cell key={`remove-${product.id}`}>
                    <div className="w-full flex justify-end">
                      <Button
                        variant="secondary"
                        onClick={() => {
                          removeProduct(productIndex);
                        }}
                        icon={XSmallIcon}
                      />
                    </div>
                  </IndexTable.Cell>
                </IndexTable.Row>
                <VariantFields
                  control={control}
                  productIndex={productIndex}
                  watchB2BPricingType={watchB2BPricingType}
                  removeProduct={removeProduct}
                />
              </Fragment>
            );
          })}
        </IndexTable>
      </Card>
    </>
  );
}

const PRODUCT_STATUS_MAP: Record<
  string,
  { tone: "info" | "attention" | "success"; label: string }
> = {
  DRAFT: { tone: "info", label: "Draft" },
  ARCHIVED: { tone: "attention", label: "Archived" },
  ACTIVE: { tone: "success", label: "Active" },
};

function ProductStatusBadge({ status }: { status?: string }) {
  if (!status) {
    return (
      <Text as="span" tone="subdued" variant="bodySm">
        —
      </Text>
    );
  }
  const config = PRODUCT_STATUS_MAP[String(status).toUpperCase()];
  if (config) return <Badge tone={config.tone}>{config.label}</Badge>;
  return (
    <Text as="span" variant="bodySm">
      {status}
    </Text>
  );
}

const VariantPrice = ({
  initPrice,
  variantId,
}: {
  initPrice: string;
  variantId: string;
}) => {
  const [price, setPrice] = useState(initPrice);

  useEffect(() => {
    fetch(`/api/product/variant/${variantId?.split("/").pop()}/price`)
      .then((response) => response.json())
      .then((data) => {
        setPrice(data.data);
      })
      .catch((error) => {
        console.error("Error:", error);
      });
  }, []);

  return (
    <Box paddingBlock="150">
      <Text variant="bodyMd" as="span" numeric>
        {price}
      </Text>
    </Box>
  );
};

const VariantFields = ({
  control,
  productIndex,
  watchB2BPricingType,
  removeProduct,
}: {
  control: any;
  productIndex: number;
  watchB2BPricingType: string;
  removeProduct: any;
}) => {
  const { fields, remove } = useFieldArray<any, any, any>({
    control,
    name: `b2bPriceListValue[${productIndex}].variants`,
    rules: {
      validate: (value) => {
        // validate every variant must have a new price
        if (value?.some((variant: any) => !variant.newPrice)) {
          return `${productIndex}-Please fill in all new prices`;
        }
      },
    },
  });

  return (
    <>
      {fields.map((variant, variantIndex) => (
        <IndexTable.Row
          rowType="child"
          key={variantIndex}
          id={variant.id}
          position={+variant.position}
        >
          <IndexTable.Cell scope="row">
            <Box paddingBlock="150" maxWidth="325px">
              <Text variant="bodyMd" as="span" fontWeight="semibold" truncate>
                {variant.title}
              </Text>
            </Box>
          </IndexTable.Cell>
          <IndexTable.Cell>
            <Box paddingBlock="150" minWidth="96px" />
          </IndexTable.Cell>
          <IndexTable.Cell key={`price-${variant.id}`}>
            <VariantPrice initPrice={variant.price} variantId={variant.vid} />
          </IndexTable.Cell>
          <IndexTable.Cell key={`edit-price-${variant.id}`}>
            <div className="w-full flex justify-end">
              <div className="py-[6px] max-w-[150px]">
                <Controller
                  name={`b2bPriceListValue[${productIndex}].variants[${variantIndex}].newPrice`}
                  control={control}
                  rules={{
                    required: "Cannot leave blank",
                  }}
                  render={({ field, fieldState }) => {
                    return (
                      <TextField
                        label=""
                        disabled={watchB2BPricingType === "PRICE_RULE"}
                        min={0}
                        value={field.value}
                        autoComplete="off"
                        onChange={(value) => {
                          if (/^\d*\.?\d*$/.test(value)) {
                            field.onChange(value);
                          }
                        }}
                        error={fieldState.error?.message}
                      />
                    );
                  }}
                />
              </div>
            </div>
          </IndexTable.Cell>
          <IndexTable.Cell>
            <div className="w-full flex justify-end">
              <Button
                variant="secondary"
                onClick={() => {
                  if (fields.length === 1) {
                    removeProduct(productIndex);
                    return;
                  }

                  remove(variantIndex);
                }}
                icon={XSmallIcon}
              />
            </div>
          </IndexTable.Cell>
        </IndexTable.Row>
      ))}
    </>
  );
};
