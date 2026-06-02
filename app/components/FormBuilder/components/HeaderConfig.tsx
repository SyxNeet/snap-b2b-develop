import { Box, Button, InlineStack, Text } from "@shopify/polaris";
import { ArrowLeftIcon } from "@shopify/polaris-icons";

interface BaseConfigHeaderProps {
  title: string;
  onBack: () => void;
}

const HeaderConfig = ({ title, onBack }: BaseConfigHeaderProps) => {
  return (
    <Box paddingBlockStart="400">
      <InlineStack blockAlign="center" wrap={false}>
        <Button icon={ArrowLeftIcon} onClick={onBack} variant="plain" />

        <div className="block text-center w-full -ml-[20px]">
          <Text as="h3" variant="headingSm" fontWeight="semibold">
            {title}
          </Text>
        </div>
      </InlineStack>
    </Box>
  );
};

export default HeaderConfig;
