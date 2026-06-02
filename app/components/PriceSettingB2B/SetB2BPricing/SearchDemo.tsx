import { useState, useCallback, useMemo } from "react";
// import { Modal, TitleBar, useAppBridge } from "@shopify/app-bridge-react";
import {
  TextField,
  Icon,
  Box,
  BlockStack,
  EmptyState,
  InlineStack,
  ButtonGroup,
  Tag,
  Button,
  Popover,
  OptionList,
  Modal,
  Frame,
  TextContainer,
} from "@shopify/polaris";
import { SearchIcon } from "@shopify/polaris-icons";

export function SearchSpecificProductB2BPricingDemo() {
  const [textFieldValue, setTextFieldValue] = useState("");
  const handleSearchChange = useCallback(
    (value: string) => setTextFieldValue(value),
    [],
  );

  //   const shopifyModal = useAppBridge();

  return (
    <Box paddingBlockStart="200">
      <BlockStack gap="200">
        <TextField
          label=""
          value={textFieldValue}
          placeholder="Search product"
          onChange={handleSearchChange}
          prefix={<Icon source={SearchIcon} tone="base" />}
          autoComplete="off"
          //   onFocus={() =>
          //     shopifyModal.modal.show("search-specific-product-modal")
          //   }
        />

        <SearchSpecificProductModal />

        <EmptyStateSearchProduct />
      </BlockStack>
    </Box>
  );
}

const SearchSpecificProductModal = () => {
  const optionTags = useMemo(
    () => [
      { value: "online_store", label: "Online Store" },
      { value: "messenger", label: "Messenger" },
      { value: "facebook", label: "Facebook" },
      { value: "wholesale", label: "Wholesale" },
      { value: "buzzfeed", label: "BuzzFeed" },
    ],
    [],
  );

  const [selectedOptions, setSelectedOptions] = useState<string[]>([]);

  const [active, setActive] = useState(true);
  const toggleActive = useCallback(() => setActive((active) => !active), []);

  const removeTag = useCallback(
    (tag: string) => () => {
      const options = [...selectedOptions];
      options.splice(options.indexOf(tag), 1);
      setSelectedOptions(options);
    },
    [selectedOptions],
  );

  const tagsMarkup = selectedOptions.map((option) => (
    <Tag key={`option-${option}`} onRemove={removeTag(option)}>
      {option}
    </Tag>
  ));

  const activator = (
    <ButtonGroup variant="segmented">
      <Button disclosure="down" onClick={toggleActive}>
        Tag
      </Button>
      <Button disclosure="down" onClick={toggleActive}>
        Collection
      </Button>
    </ButtonGroup>
  );

  //   const [active, setActive] = useState(true);

  const handleChange = useCallback(() => setActive(!active), [active]);

  //   const activator = <Button onClick={handleChange}>Open</Button>;

  return (
    // <Modal id="search-specific-product-modal" variant="max">
    //   <TitleBar title="Select products"></TitleBar>

    //   <Box paddingInline="300" paddingBlock="200" width="100%">
    //     <InlineStack gap="200" align="space-between">
    //       <Box width="100%" maxWidth="425px">
    //         <TextField
    //           label=""
    //           value={""}
    //           placeholder="Search product"
    //           onChange={() => {}}
    //           prefix={<Icon source={SearchIcon} tone="base" />}
    //           autoComplete="off"
    //         />

    //         <Box paddingBlockStart="200">
    //           <InlineStack gap="150" align="start">
    //             {tagsMarkup}
    //           </InlineStack>
    //         </Box>
    //       </Box>

    //       {/* <ButtonGroup variant="segmented">
    //         <Button disclosure="down">Tag</Button>
    //         <Button disclosure="down">Collection</Button>
    //       </ButtonGroup> */}

    //       <div style={{ height: "225px" }}>
    //         <Popover
    //           active={active}
    //           activator={activator}
    //           autofocusTarget="first-node"
    //           onClose={toggleActive}
    //         >
    //           <OptionList
    //             onChange={setSelectedOptions}
    //             options={optionTags}
    //             selected={selectedOptions}
    //             allowMultiple
    //           />
    //         </Popover>
    //       </div>
    //     </InlineStack>
    //   </Box>
    // </Modal>
    <div style={{ height: "500px" }}>
      <Frame>
        <Modal
          activator={activator}
          open={active}
          onClose={handleChange}
          title="Reach more shoppers with Instagram product tags"
          primaryAction={{
            content: "Add Instagram",
            onAction: handleChange,
          }}
          secondaryActions={[
            {
              content: "Learn more",
              onAction: handleChange,
            },
          ]}
        >
          <Modal.Section>
            <div style={{ height: "225px" }}>
              <Popover
                active={active}
                activator={activator}
                autofocusTarget="first-node"
                onClose={toggleActive}
              >
                <OptionList
                  onChange={setSelectedOptions}
                  options={optionTags}
                  selected={selectedOptions}
                  allowMultiple
                />
              </Popover>
            </div>
          </Modal.Section>
        </Modal>
      </Frame>
    </div>
  );
};

const EmptyStateSearchProduct = () => {
  return (
    <EmptyState
      heading="No products added"
      action={{ content: "Add products" }}
      // secondaryAction={{
      //   content: 'Learn more',
      //   url: 'https://help.shopify.com',
      // }}
      image="/svg/products-empty-state.svg"
    >
      <p>Before you open your store, first you need some products.</p>
    </EmptyState>
  );
};
