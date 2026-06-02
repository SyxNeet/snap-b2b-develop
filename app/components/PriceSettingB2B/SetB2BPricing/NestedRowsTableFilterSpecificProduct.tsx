import type { IndexTableProps, IndexTableRowProps } from "@shopify/polaris";
import {
  Avatar,
  Box,
  IndexTable,
  InlineStack,
  Scrollable,
  Text,
  useBreakpoints,
  useIndexResourceState,
} from "@shopify/polaris";
import { Fragment } from "react";

interface Props {
  products: any[];
}

export function NestedRowsTableFilterSpecificProduct(props: Props) {
  interface Product {
    id: string;
    color: string;
    size: string;
    image?: string;
    quantity?: number;
    price?: string;
    disabled?: boolean;
  }

  interface ProductRow extends Product {
    position: number;
  }

  interface ProductGroup {
    id: string;
    position: number;
    products: ProductRow[];
  }

  interface Groups {
    [key: string]: ProductGroup;
  }

  const rows: Product[] = [
    {
      id: "3411",
      size: "Small",
      color: "Orange",
      image: "",
      quantity: 11,
      price: "$2,400",
    },
    {
      id: "2562",
      quantity: 30,
      price: "$975",
      size: "Medium",
      color: "Orange",
    },
    {
      id: "4102",
      quantity: 27,
      price: "$2885",
      size: "Large",
      color: "Orange",
    },
    {
      id: "2564",
      quantity: 19,
      price: "$1,209",
      size: "Small",
      color: "Red",
      //   disabled: true,
    },
    {
      id: "2563",
      quantity: 22,
      price: "$1,400",
      size: "Small",
      color: "Green",
    },
    {
      id: "2563",
      quantity: 22,
      price: "$1,400",
      size: "Large",
      color: "Blue",
    },
  ];

  const columnHeadings = [
    { title: "Select products", id: "column-header--size" },
  ];

  const groupRowsByGroupKey = (
    groupKey: keyof Product,
    resolveId: (groupVal: string) => string,
  ) => {
    let position = -1;
    const groups: Groups = rows.reduce((groups: Groups, product: Product) => {
      const groupVal: string = product[groupKey] as string;
      if (!groups[groupVal]) {
        position += 1;

        groups[groupVal] = {
          position,
          products: [],
          id: resolveId(groupVal),
        };
      }
      groups[groupVal].products.push({
        ...product,
        position: position + 1,
      });

      position += 1;
      return groups;
    }, {});

    return groups;
  };

  const resourceName = {
    singular: "product",
    plural: "products",
  };

  const { selectedResources, allResourcesSelected, handleSelectionChange } =
    useIndexResourceState(rows as unknown as { [key: string]: unknown }[], {
      resourceFilter: ({ disabled }) => !disabled,
    });

  const groupedProducts = groupRowsByGroupKey(
    "color",
    (color) => `color--${color.toLowerCase()}`,
  );

  const rowMarkup = Object.keys(groupedProducts).map((color, index) => {
    const { products, position, id: productId } = groupedProducts[color];
    let selected: IndexTableRowProps["selected"] = false;

    const someProductsSelected = products.some(({ id }) =>
      selectedResources.includes(id),
    );

    const allProductsSelected = products.every(({ id }) =>
      selectedResources.includes(id),
    );

    if (allProductsSelected) {
      selected = true;
    } else if (someProductsSelected) {
      selected = "indeterminate";
    }

    const selectableRows = rows.filter(({ disabled }) => !disabled);
    const rowRange: IndexTableRowProps["selectionRange"] = [
      selectableRows.findIndex((row) => row.id === products[0].id),
      selectableRows.findIndex(
        (row) => row.id === products[products.length - 1].id,
      ),
    ];

    const disabled = products.every(({ disabled }) => disabled);

    return (
      <Fragment key={productId}>
        <IndexTable.Row
          rowType="data"
          selectionRange={rowRange}
          id={`Parent-${index}`}
          position={position}
          selected={selected}
          disabled={disabled}
          accessibilityLabel={`Select all products which have variant ${color}`}
        >
          <IndexTable.Cell scope="col" id={productId}>
            <Box paddingBlock="150">
              <InlineStack gap="300" blockAlign="center">
                <Avatar customer size="md" name={color} />

                <Text as="span" fontWeight="semibold">
                  {color}
                </Text>
              </InlineStack>
            </Box>
          </IndexTable.Cell>
        </IndexTable.Row>

        {products.map(
          ({ id, size, quantity, price, position, disabled }, rowIndex) => (
            <IndexTable.Row
              rowType="child"
              key={rowIndex}
              id={id}
              position={position}
              selected={selectedResources.includes(id)}
              disabled={disabled}
            >
              <IndexTable.Cell
                scope="row"
                headers={`${columnHeadings[0].id} ${productId}`}
              >
                <Box paddingBlock="150">
                  <Text variant="bodyMd" as="span">
                    {size}
                  </Text>
                </Box>
              </IndexTable.Cell>
            </IndexTable.Row>
          ),
        )}
      </Fragment>
    );
  });

  return (
    <Scrollable
      shadow
      focusable
      scrollbarGutter="stable"
      scrollbarWidth="thin"
      style={{ maxHeight: "320px", height: "100%" }}
      onScrolledToBottom={() => {
      }}
    >
      <IndexTable
        condensed={useBreakpoints().smDown}
        onSelectionChange={handleSelectionChange}
        selectedItemsCount={
          allResourcesSelected ? "All" : selectedResources.length
        }
        resourceName={resourceName}
        itemCount={rows.length}
        headings={columnHeadings as IndexTableProps["headings"]}
      >
        {rowMarkup}
      </IndexTable>
    </Scrollable>
  );
}
