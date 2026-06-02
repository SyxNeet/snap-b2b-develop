// Code old: layout 2 cards recommendation app

import {
  Badge,
  BlockStack,
  Button,
  Card,
  Grid,
  Icon,
  InlineStack,
  Text,
} from "@shopify/polaris";
import { PlusIcon, XIcon } from "@shopify/polaris-icons";

interface Props {
  onClose: () => void;
}

interface IRecommendationProp {
  badgeText: string;
  appRatingStars: string;
  appName: string;
  appDescription: string;
  appImageURL: string;
  onClick: () => void;
}

const recommendedApps: IRecommendationProp[] = [
  {
    badgeText: "Boost conversion",
    appRatingStars: "5.0",
    appName: "Snap Slide Cart Progress Bar",
    appDescription:
      "Boost sales w/ diverse slide cart drawer, progress bar designs",
    appImageURL:
      "https://cdn.shopify.com/s/files/1/0584/0954/9901/files/Snap-Cart-Logo.svg?v=1745316719",
    onClick: () =>
      window.open(
        "https://apps.shopify.com/snap-cart-drawer-cart-upsell?utm_source=B2B+recommendation&utm_medium=cross+promotion",
        "_blank",
      ),
  },
  {
    badgeText: "Store Display",
    appRatingStars: "5.0",
    appName: "Snap Price Design Badge & Icon",
    appDescription:
      "Improve add to cart rate with stunning price badges & layouts",
    appImageURL:
      "https://cdn.shopify.com/s/files/1/0584/0954/9901/files/Snap-Price-Logo.svg?v=1745295302",
    onClick: () =>
      window.open(
        "https://apps.shopify.com/snap-price-design-icon?utm_source=B2B+recommendation&utm_medium=cross+promotion",
        "_blank",
      ),
  },
];

export function RecommendationAppOld(props: Props) {
  return (
    <div className="relative group">
      <Card roundedAbove="xs">
        <BlockStack gap="400">
          <Text as="h2" variant="headingSm">
            Boost your store performance with our apps
          </Text>

          <Grid>
            {recommendedApps.map((app, index) => (
              <Grid.Cell
                columnSpan={{ xs: 6, sm: 6, md: 3, lg: 6 }}
                key={index}
              >
                <div className="group rounded-xl outline-none outline-offset-0 hover:outline hover:outline-[1.6px] hover:outline-[#319768] transition-all duration-300">
                  <Card roundedAbove="xs">
                    <InlineStack
                      gap="300"
                      align="start"
                      blockAlign="start"
                      wrap={false}
                    >
                      <img
                        className="flex flex-shrink-0 w-[34px] h-[34px] rounded-[4px] aspect-square overflow-hidden"
                        src={app.appImageURL}
                        alt={`${app.appName} Logo`}
                      />

                      <BlockStack gap="200" align="start">
                        <InlineStack
                          gap="200"
                          align="space-between"
                          blockAlign="center"
                        >
                          <Badge tone="info">{app.badgeText}</Badge>

                          <InlineStack
                            gap="200"
                            align="start"
                            blockAlign="center"
                            wrap={false}
                          >
                            <img
                              className="w-[16px] h-[16px]"
                              src="https://cdn.shopify.com/s/files/1/0584/0954/9901/files/Star.svg?v=1744170167"
                              alt="Star Icon"
                            />
                            <Text
                              as="p"
                              variant="bodyMd"
                              fontWeight="medium"
                              tone="subdued"
                            >
                              {app.appRatingStars}
                            </Text>
                          </InlineStack>
                        </InlineStack>

                        <BlockStack gap="200" inlineAlign="start">
                          <BlockStack gap="100">
                            <Text
                              as="h3"
                              variant="bodyMd"
                              fontWeight="semibold"
                            >
                              {app.appName}
                            </Text>
                            <Text as="p" variant="bodyMd" tone="subdued">
                              {app.appDescription}
                            </Text>
                          </BlockStack>

                          <Button
                            variant="secondary"
                            icon={PlusIcon}
                            onClick={app.onClick}
                          >
                            Add app
                          </Button>
                        </BlockStack>
                      </BlockStack>
                    </InlineStack>
                  </Card>
                </div>
              </Grid.Cell>
            ))}
          </Grid>
        </BlockStack>
      </Card>

      <button
        className="invisible group-hover:visible absolute top-2 right-2 p-1 bg-[#fff9] text-[#8a8a8a] backdrop-blur rounded-lg hover:text-[#616161] hover:bg-[#f1f1f1] transition-colors duration-300"
        onClick={props.onClose}
      >
        <Icon source={XIcon} tone="inherit" />
      </button>
    </div>
  );
}
