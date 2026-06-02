import React from "react";
import { Button, InlineStack, Text } from "@shopify/polaris";
import { ArrowLeftIcon } from "@shopify/polaris-icons";

interface BaseConfigHeaderProps {
  title: string;
  onBack: () => void;
}

const BaseConfigHeader = ({ title, onBack }: BaseConfigHeaderProps) => {
  return (
    <InlineStack blockAlign="center" wrap={false}>
      <Button
        icon={ArrowLeftIcon}
        onClick={onBack}
        variant="plain"
        size="slim"
      />
      <div className="block text-center w-full -ml-[20px]">
        <Text as="h3" variant="headingSm" fontWeight="semibold">
          {title}
        </Text>
      </div>
    </InlineStack>
  );
};

export default BaseConfigHeader;
