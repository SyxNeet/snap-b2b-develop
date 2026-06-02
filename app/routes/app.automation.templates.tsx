import { LoaderFunctionArgs } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import {
  Bleed,
  BlockStack,
  Button,
  Card,
  Grid,
  InlineStack,
  Page,
  Text,
  Tooltip,
} from "@shopify/polaris";
import { Modal } from "antd";
import React from "react";
import ClientOnly from "~/components/common/ClientOnly";

export function loader({ request }: LoaderFunctionArgs) {
  const templateTagAllOrder =
    process.env.SHOPIFY_TAG_ORDER_MADE_BY_B2B_CUSTOMER_ID;
  const templateAutoCancelLowQty =
    process.env.SHOPIFY_AUTO_CANCEL_LOW_QTY_ORDERS_ID;
  const templateTagB2BCustomers =
    process.env.SHOPIFY_TAG_B2B_CUSTOMERS_TEMPLATE_ID;

  return {
    templateTagAllOrder,
    templateAutoCancelLowQty,
    templateTagB2BCustomers,
  };
}

export default function AutomationTemplates() {
  const {
    templateTagAllOrder,
    templateAutoCancelLowQty,
    templateTagB2BCustomers,
  } = useLoaderData<typeof loader>();

  const automationTemplates = [
    {
      id: 1,
      title: "Tag all orders made by B2B customers",
      description:
        "To distinguish sales between wholesaler and retailer, you can tag all orders made by B2B customers registered. Please edit the condition and fill in the tag(s) you assigned to your B2B customers for the flow to work.",
      category: "Orders, B2B",
    },
    {
      id: 2,
      title: "Automatically cancel orders that don't reach minimum quantity",
      description:
        "To set order quantity limit for B2B customers. All orders with less than threshold quantity will be canceled.",
      category: "Orders, B2B",
    },
    {
      id: 3,
      title: "Tag B2B customers",
      description:
        "To assign tag to your customers based on certain conditions.",
      category: "Customers",
    },
  ];

  return (
    <Page
      title="Automation templates"
      backAction={{ content: "Automation", url: "/app/automation" }}
      primaryAction={
        <Button
          variant="secondary"
          onClick={() => {
            window.open("https://admin.shopify.com/apps/flow");
          }}
        >
          Create new in Flow
        </Button>
      }
    >
      <div style={{ marginBlockEnd: "24px" }}>
        <Grid>
          {automationTemplates.map(
            ({ id, title, description, category }, index) => (
              <Grid.Cell
                key={index}
                columnSpan={{ xs: 6, sm: 3, md: 2, lg: 4, xl: 4 }}
              >
                <div
                  className="cursor-pointer hover:-translate-y-1 transition-all duration-300 hover:shadow-lg rounded-xl"
                  onClick={(e) => {
                    e.preventDefault();

                    function getTemplateId(index: number) {
                      switch (index) {
                        case 0:
                          return templateTagAllOrder;
                        case 1:
                          return templateAutoCancelLowQty;
                        case 2:
                          return templateTagB2BCustomers;
                        default:
                          return "";
                      }
                    }

                    window.open(
                      `https://admin.shopify.com/apps/flow/editor/templates/dev/${getTemplateId(index)}`,
                    );
                  }}
                >
                  <Card roundedAbove="xs">
                    <div className="flex flex-col justify-between gap-2 h-[180px]">
                      <BlockStack gap="200">
                        <div className="text-[14px] font-[650] leading-5 line-clamp-3">
                          {title}
                        </div>
                        <div className="text-[13px] font-[450] leading-5 line-clamp-4">
                          {description}
                        </div>
                      </BlockStack>

                      <InlineStack gap="200" align="space-between">
                        <div className="w-fit max-w-[50%]">
                          <Tooltip content={category}>
                            <Text
                              as="p"
                              variant="bodyMd"
                              tone="subdued"
                              truncate
                            >
                              {category}
                            </Text>
                          </Tooltip>
                        </div>

                        <InlineStack gap="200">
                          <Tooltip content="Shopify">
                            <div className="w-6 h-6 rounded-lg">
                              <img
                                className="w-full h-full object-cover object-center aspect-square"
                                src="/svg/shopify-icon.svg"
                                alt="shopify icon"
                              />
                            </div>
                          </Tooltip>

                          <Tooltip content="SnapB2B">
                            <div className="w-6 h-6 rounded-lg">
                              <img
                                className="w-full h-full object-cover object-center aspect-square"
                                src="/svg/wizz-icon.svg"
                                alt="wizz icon"
                              />
                            </div>
                          </Tooltip>
                        </InlineStack>
                      </InlineStack>
                    </div>
                  </Card>
                </div>
              </Grid.Cell>
            ),
          )}
        </Grid>
      </div>
    </Page>
  );
}

const ShopifyFlowModal = () => {
  const [open, setOpen] = React.useState<boolean>(false);

  const showShopifyFlowModal = () => {
    setOpen(true);
  };

  const handleCancel = () => {
    setOpen(false);
  };

  return (
    <>
      <button onClick={showShopifyFlowModal}>Open Modal</button>
      <ClientOnly>
        <Modal
          closable={false}
          maskClosable={true}
          footer={false}
          open={open}
          centered
          destroyOnClose={true}
          width="380px"
          onCancel={handleCancel}
        >
          <Bleed marginInline="200" marginBlockStart="100" marginBlockEnd="400">
            <InlineStack gap="300">
              <div className="w-14 h-14 rounded-lg flex-shrink-0">
                <img
                  className="w-full h-full object-cover object-center aspect-square"
                  src="/svg/shopify-flow.svg"
                  alt="Shopify flow app"
                />
              </div>

              <div className="flex flex-col gap-1 items-start w-[calc(100%-56px-12px)]">
                <div className="flex gap-1 items-start justify-between w-full">
                  <BlockStack gap="100">
                    <Text as="h3" variant="headingSm">
                      Shopify Flow
                    </Text>

                    <InlineStack gap="100" blockAlign="center">
                      <img src="/svg/star-icon.svg" alt="star icon" />
                      <Text as="p" variant="bodySm">
                        3.7 (75)
                      </Text>
                      <span className="w-1 h-1 bg-[#616161] rounded-full mx-[2px]"></span>
                      <Text as="p" variant="bodySm">
                        Free
                      </Text>
                    </InlineStack>
                  </BlockStack>

                  <Button variant="secondary">Install</Button>
                </div>

                <Text as="p" variant="bodySm">
                  Automate everything and get back to business
                </Text>
              </div>
            </InlineStack>
          </Bleed>
        </Modal>
      </ClientOnly>
    </>
  );
};
