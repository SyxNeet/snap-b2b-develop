import {
  Bleed,
  BlockStack,
  Card,
  Divider,
  InlineGrid,
  Text,
} from "@shopify/polaris";

interface Props {
  title: string;
  children: React.ReactNode;
  isShowDivider?: boolean;
}

const CardSection = ({ isShowDivider = true, ...props }: Props) => {
  return (
    <Card roundedAbove="sm">
      <BlockStack gap="200">
        <InlineGrid columns="1fr auto">
          <Text as="h2" variant="headingMd">
            {props.title}
          </Text>
        </InlineGrid>
        {isShowDivider && (
          <Bleed marginInline="400">
            <Divider />
          </Bleed>
        )}
        {props.children}
      </BlockStack>
    </Card>
  );
};

export default CardSection;
