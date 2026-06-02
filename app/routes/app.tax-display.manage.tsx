import { useNavigate } from "@remix-run/react";
import {
  Badge,
  BlockStack,
  Box,
  Button,
  ButtonGroup,
  Card,
  InlineGrid,
  InlineStack,
  Layout,
  Page,
  Text,
} from "@shopify/polaris";
import { ExternalIcon } from "@shopify/polaris-icons";

interface PricingCard {
  id: string;
  title: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
  isBadgeNew?: boolean;
  primaryButtonText: string;
  primaryButtonAction: () => void;
  primaryButtonIcon?: typeof ExternalIcon;
  secondaryButtonText?: string;
  secondaryButtonAction?: () => void;
}

export default function Pricing() {
  const navigate = useNavigate();

  const pricingCards: PricingCard[] = [
    {
      id: "tax-display",
      title: "Tax display",
      description: "Display product prices before/after tax on the storefront",
      imageSrc:
        "https://cdn.shopify.com/s/files/1/0584/0954/9901/files/TaxDisplayBanner.svg?v=1750051005",
      imageAlt: "TaxDisplay",
      primaryButtonText: "Configuration",
      primaryButtonAction: () => {
        navigate("/app/tax-display/settings");
      },
    },
    {
      id: "tax-exempt",
      title: "Tax exemption",
      description:
        "Manage VAT/tax exemption rules, apply to customer groups, and validate tax IDs on cart",
      imageSrc:
        "https://cdn.shopify.com/s/files/1/0853/0722/8194/files/TaxExemptBanner.png?v=1772617877",
      imageAlt: "TaxExempt",
      primaryButtonText: "Configuration",
      primaryButtonAction: () => {
        navigate("/app/tax-exempt");
      },
    },
  ];

  return (
    <Page title="Tax settings">
      <Box paddingBlockEnd="400">
        <Layout>
          <Layout.Section>
            <BlockStack gap="400">
              {pricingCards.map((card) => (
                <div
                  key={card.id}
                  className="group hover:drop-shadow-xl transition-all duration-500"
                >
                  <Card roundedAbove="xs" padding="0">
                    <InlineGrid
                      gap={{ xs: "0", sm: "0", md: "0", lg: "0", xl: "0" }}
                      columns={{
                        xs: 1,
                        md: "2.5fr 4fr",
                        lg: "1.35fr 3fr",
                      }}
                    >
                      <div className="flex h-full overflow-hidden">
                        <img
                          className="w-full object-cover object-center group-hover:scale-[1.03] group-hover:transition-transform group-hover:duration-500"
                          src={card.imageSrc}
                          alt={card.imageAlt}
                        />
                      </div>

                      <div className="flex flex-col h-full justify-between p-4 gap-8 sm:gap-9 md:gap-12">
                        <BlockStack gap="200">
                          <InlineStack gap="200" blockAlign="center">
                            <Text as="h2" variant="headingMd">
                              {card.title}
                            </Text>
                            {card.isBadgeNew && <Badge tone="new">New</Badge>}
                          </InlineStack>

                          <Text as="p" variant="bodyMd">
                            {card.description}
                          </Text>
                        </BlockStack>

                        <ButtonGroup>
                          <Button
                            icon={card.primaryButtonIcon}
                            variant="primary"
                            onClick={card.primaryButtonAction}
                          >
                            {card.primaryButtonText}
                          </Button>

                          {card.secondaryButtonText &&
                            card.secondaryButtonAction && (
                              <Button
                                variant="secondary"
                                onClick={card.secondaryButtonAction}
                              >
                                {card.secondaryButtonText}
                              </Button>
                            )}
                        </ButtonGroup>
                      </div>
                    </InlineGrid>
                  </Card>
                </div>
              ))}
            </BlockStack>
          </Layout.Section>
        </Layout>
      </Box>
    </Page>
  );
}
