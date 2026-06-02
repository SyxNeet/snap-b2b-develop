import { Banner, Text } from "@shopify/polaris";

const WarningBanner = ({
  open,
  onDismiss,
  message,
}: {
  open: null | boolean;
  onDismiss: () => void;
  message: string;
}) => {
  return (
    open && (
      <Banner
        onDismiss={onDismiss}
        title="Notice when changing theme"
        tone="warning"
      >
        <Text as="p">{message}</Text>
      </Banner>
    )
  );
};

export default WarningBanner;
