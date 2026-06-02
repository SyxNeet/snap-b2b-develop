import {
  BlockStack,
  Box,
  Button,
  Card,
  InlineGrid,
  InlineStack,
  Layout,
  Page,
  Text,
} from "@shopify/polaris";
import { useNavigate, useLocation } from "@remix-run/react";

interface Template {
  id: string;
  name: string;
  description: string;
  imageURL: string;
  imageAlt: string;
  buttonText: string;
  buttonAction: () => void;
}

export default function RegistrationTemplate() {
  const navigate = useNavigate();
  const location = useLocation();
  const previousPath = location.state?.previousPath || "/app/registration";

  const templates: Template[] = [
    {
      id: "basic",
      name: "Basic",
      description:
        "Captures basic customer details like name, email, phone, and address",
      imageURL:
        "https://cdn.shopify.com/s/files/1/0584/0954/9901/files/BasicBanner.svg?v=1755067912",
      imageAlt: "Template Basic",
      buttonText: "Select",
      buttonAction: () => {
        navigate("/app/registration/forms/new?template=basic");
      },
    },
    {
      id: "multi-step",
      name: "Multi-step",
      description: "Captures exhaustive company details in a 2 page form",
      imageURL:
        "https://cdn.shopify.com/s/files/1/0584/0954/9901/files/MultiStepBanner.svg?v=1755067912",
      imageAlt: "Template Multi-step",
      buttonText: "Select",
      buttonAction: () => {
        navigate("/app/registration/forms/new?template=multi-step");
      },
    },
  ];

  return (
    <Page
      title="Form templates"
      backAction={{
        content: "Back",
        onAction: () => {
          navigate(previousPath);
        },
      }}
    >
      <Box paddingBlockEnd="400">
        <Layout>
          <Layout.Section>
            <InlineGrid
              gap={{ xs: "400" }}
              columns={{
                xs: 1,
                md: "1fr 1fr",
                lg: "1fr 1fr 1fr",
              }}
            >
              {templates.map((template) => (
                <div
                  className="group hover:drop-shadow-xl transition-all duration-500"
                  key={template.id}
                >
                  <Card roundedAbove="xs" padding="0">
                    <div className="h-[178px] max-w-[322px]">
                      <img
                        className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-all duration-500"
                        src={template.imageURL}
                        alt={template.imageAlt}
                      />
                    </div>

                    <Box padding="400">
                      <BlockStack gap="400">
                        <Text as="h3" variant="headingSm">
                          {template.name}
                        </Text>
                        <Text as="p" variant="bodyMd">
                          {template.description}
                        </Text>

                        <InlineStack align="end">
                          <Button
                            variant="primary"
                            onClick={template.buttonAction}
                          >
                            {template.buttonText}
                          </Button>
                        </InlineStack>
                      </BlockStack>
                    </Box>
                  </Card>
                </div>
              ))}
            </InlineGrid>
          </Layout.Section>
        </Layout>
      </Box>
    </Page>
  );
}
