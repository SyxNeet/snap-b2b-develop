import { MetaFunction, useNavigate, useNavigation } from "@remix-run/react";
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

export const meta: MetaFunction = () => {
  return [{ title: "Price-manage" }];
};
export default function Pricing() {
  const navigate = useNavigate();
  const navigation = useNavigation();
  const isLoading = navigation.state === "loading";

  const pricingCards: PricingCard[] = [
    {
      id: "b2b-pricing",
      title: "Set up B2B pricing",
      description: "Create price list and price rules for B2B customers",
      imageSrc: "/svg/b2b-pricing.svg",
      imageAlt: "B2BPricing",
      primaryButtonText: "Set up B2B pricing",
      primaryButtonAction: () => {
        navigate("/app/price/setting/b2b-pricing");
      },
      // secondaryButtonText: "Manage price list",
      // secondaryButtonAction: () => {
      //   navigate("/app/price/list");
      // },
    },
    {
      id: "quantity-breaks",
      title: "Set up quantity breaks",
      description: "Set up quantity breaks rules for your tagged B2B customers",
      imageSrc: "/svg/b2b-discount.svg",
      imageAlt: "B2BPricing",
      primaryButtonText: "Create quantity breaks",
      primaryButtonAction: () => {
        navigate("/app/price/setting/quantity-break/new");
      },
      isBadgeNew: true,
      // secondaryButtonText: "Manage price list",
      // secondaryButtonAction: () => {
      //   navigate("/app/price/list");
      // },
    },
    {
      id: "hide-price",
      title: "Hide price",
      description: "Control who can see your product prices",
      imageSrc:
        "https://cdn.shopify.com/s/files/1/0584/0954/9901/files/HidePrice.svg?v=1741749650",
      imageAlt: "HidePrice",
      primaryButtonText: "Configuration",
      primaryButtonAction: () => {
        navigate("/app/price/setting/hide-price");
      },
    },
    {
      id: "unit-price",
      title: "Unit Price",
      description: "Display price per unit (volume, weight, or item-based)",
      imageSrc:
        "https://cdn.shopify.com/s/files/1/0584/0954/9901/files/UnitPriceBanner.svg?v=1748833364",
      imageAlt: "UnitPrice",
      isBadgeNew: false,
      primaryButtonText: "Configuration",
      primaryButtonAction: () => {
        navigate("/app/price/setting/unit-price");
      },
    },
    // {
    //   id: "tax-display",
    //   title: "Tax display",
    //   description: "Display product prices before/after tax on the storefront",
    //   imageSrc:
    //     "https://cdn.shopify.com/s/files/1/0584/0954/9901/files/TaxDisplayBanner.svg?v=1750051005",
    //   imageAlt: "TaxDisplay",
    //   primaryButtonText: "Configuration",
    //   primaryButtonAction: () => {
    //     navigate("/app/price/setting/tax-display");
    //   },
    // },
    // {
    //   id: "b2b-discount",
    //   title: "Set up B2B discounts",
    //   description: "Set up quantity breaks rules for your tagged B2B customers",
    //   imageSrc: "/svg/b2b-discount.svg",
    //   imageAlt: "QuantityBreaks",
    //   primaryButtonIcon: ExternalIcon,
    //   primaryButtonText: "Create Quantity breaks",
    //   primaryButtonAction: () => {
    //     window.open(
    //       "https://admin.shopify.com/apps/snap-bundle-volume-discount/app/offers/volume-offer/new",
    //       "_blank",
    //     );
    //   },
    // },
  ];

  return (
    <Page
      title="Pricing"
      secondaryActions={
        <Button onClick={() => navigate("/app/price/list")}>
          Manage price list
        </Button>
      }
    >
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
                            loading={
                              isLoading &&
                              card.id ===
                                navigation.location?.pathname.split("/").pop()
                            }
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
