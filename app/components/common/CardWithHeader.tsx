import { Bleed, BlockStack, Card, Divider, Text } from "@shopify/polaris";

interface Props {
  title: string;
  children: React.ReactNode;
}

const CardWithHeader = (props: Props) => {
  return (
    <Card>
      <BlockStack gap={"400"}>
        <Text as="h2" variant="headingSm">
          {props.title}
        </Text>
        <Bleed marginInline="400">
          <Divider />
        </Bleed>
        {props.children}
      </BlockStack>
    </Card>
  );
};

export default CardWithHeader;
