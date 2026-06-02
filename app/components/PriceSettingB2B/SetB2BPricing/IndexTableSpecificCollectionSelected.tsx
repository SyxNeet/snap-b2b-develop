import {
  Avatar,
  Box,
  Button,
  Card,
  EmptyState,
  IndexTable,
  InlineError,
  InlineStack,
  Text,
} from "@shopify/polaris";
import { XSmallIcon } from "@shopify/polaris-icons";
import { Fragment } from "react";
import { useFieldArray, useFormContext } from "react-hook-form";

interface Props {
  searchValue: string;
}

export function IndexTableSpecificCollectionSelected(props: Props) {
  const {
    control,
    watch,
    formState: { errors },
  } = useFormContext<{
    applyToCollectionList: Array<{
      id: string;
      title: string;
      productsCount: number;
      image: {
        id: string;
        originalSrc: string;
      };
    }>;
  }>();

  const { fields, remove } = useFieldArray({
    control,
    name: "applyToCollectionList",
    rules: {
      validate: (value) => {
        if (value.length === 0) {
          return "Please select at least one collection";
        }
        return true;
      },
    },
  });

  const watchApplyToCollectionList = watch("applyToCollectionList");

  const currentItems = fields.filter((item) =>
    item.title.toLowerCase().includes(props.searchValue.toLowerCase()),
  );

  return (
    <>
      {errors.applyToCollectionList && (
        <InlineError
          fieldID="collectionList"
          message={errors.applyToCollectionList.root?.message ?? ""}
        />
      )}

      <Card padding="0" roundedAbove="xs">
        <IndexTable
          selectable={false}
          resourceName={{
            singular: "collection",
            plural: "collections",
          }}
          itemCount={watchApplyToCollectionList.length}
          headings={[
            { id: "column-header--title", title: "Collection" },
            {
              id: "column-header--quantity",
              title: "Quantity",
            },
            {
              id: "column-header--action",
              alignment: "end",
              title: "Action",
            },
          ]}
          emptyState={
            <EmptyState
              heading="No collection added"
              image="/svg/products-empty-state.svg"
            >
              <p>Before you open your store, first you need some collection.</p>
            </EmptyState>
          }
        >
          {currentItems.map((item, index) => {
            return (
              <Fragment key={item.id}>
                <IndexTable.Row
                  rowType="data"
                  id={item.id}
                  position={index}
                  accessibilityLabel={`Select all collection which have title ${item.title}`}
                  key={item.id}
                >
                  <IndexTable.Cell
                    scope="col"
                    id={`title-${item.id}`}
                    key={`title-${item.id}`}
                  >
                    <Box paddingBlock="150" width="300px">
                      <InlineStack gap="300" blockAlign="center" wrap={false}>
                        <div className="flex-shrink-0">
                          <Avatar
                            customer
                            size="xl"
                            name={item.title}
                            source={item.image?.originalSrc}
                          />
                        </div>
                        <Text
                          variant="bodyMd"
                          as="p"
                          fontWeight="semibold"
                          truncate
                        >
                          {item.title}
                        </Text>
                      </InlineStack>
                    </Box>
                  </IndexTable.Cell>
                  <IndexTable.Cell scope="col">
                    <Box paddingBlock="150">
                      <Text variant="bodyMd" as="span" fontWeight="medium">
                        {item.productsCount}{" "}
                        {item.productsCount > 1 ? "products" : "product"}
                      </Text>
                    </Box>
                  </IndexTable.Cell>
                  <IndexTable.Cell key={`remove-${item.id}`}>
                    <div className="w-full flex justify-end">
                      <Button
                        variant="secondary"
                        onClick={() => {
                          remove(index);
                        }}
                        icon={XSmallIcon}
                      />
                    </div>
                  </IndexTable.Cell>
                </IndexTable.Row>
              </Fragment>
            );
          })}
        </IndexTable>
      </Card>
    </>
  );
}
