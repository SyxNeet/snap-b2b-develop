import {
  BlockStack,
  Button,
  Card,
  Grid,
  InlineStack,
  Text,
} from "@shopify/polaris";

interface FeatureB2BType {
  id: string;
  title: string;
  description: string;
  image: string;
  linkToCreatePage: string;
}

const featureB2BTypes: FeatureB2BType[] = [
  {
    id: "b2b-pricing",
    title: "B2B Pricing",
    description: "Create different pricing for your B2B customers",
    image: "/svg/b2b-pricing-dashboard.svg",
    linkToCreatePage: "/app/price/manage",
  },
  {
    id: "b2b-registration",
    title: "B2B Registration",
    description: "Create embed form to convert your customers to B2B customers",
    image: "/svg/b2b-registration-dashboard.svg",
    linkToCreatePage: "/app/registration",
  },
  {
    id: "quick-order-form",
    title: "Quick order form",
    description: "Create quick order form to optimize B2B customer experience",
    image: "/svg/quick-order-form-dashboard.svg",
    linkToCreatePage: "/app/quick-order-form",
  },
];

export function ChooseFeatures() {
  return (
    <Card roundedAbove="xs">
      <BlockStack gap="400">
        <BlockStack gap="100">
          <Text as="h2" variant="headingSm">
            Choose feature
          </Text>
        </BlockStack>

        <Grid
          columns={{
            xs: 1,
            sm: 1,
            md: 2,
            lg: 3,
            xl: 3,
          }}
        >
          {featureB2BTypes.map((item, index) => (
            <div
              key={index}
              className="group rounded-lg hover:rounded-xl outline-none outline-offset-0 hover:outline hover:outline-[1.6px] hover:outline-[#319768] transition-all duration-300"
            >
              <Card roundedAbove="xs" padding="300">
                <BlockStack gap="300">
                  <InlineStack
                    gap="300"
                    align="space-between"
                    blockAlign="start"
                    wrap={false}
                  >
                    <BlockStack gap="100">
                      <Text variant="headingSm" as="h5">
                        {item.title}
                      </Text>
                      <div className="sm:min-h-5 md:min-h-10 lg:min-h-10">
                        <Text variant="bodyMd" as="h5">
                          {item.description}
                        </Text>
                      </div>
                    </BlockStack>

                    <img
                      className="group-hover:animate-pulse"
                      src={item.image}
                      alt="feature-b2b-img"
                      loading="lazy"
                    />
                  </InlineStack>

                  <InlineStack gap="300" align="space-between">
                    <Button
                      variant="primary"
                      size="medium"
                      url={item.linkToCreatePage}
                    >
                      Set up
                    </Button>
                  </InlineStack>
                </BlockStack>
              </Card>
            </div>
          ))}
        </Grid>
      </BlockStack>
    </Card>
  );
}
