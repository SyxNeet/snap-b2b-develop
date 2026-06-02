import React from "react";
import { InlineStack, Tag } from "@shopify/polaris";

const NetTermTagList = ({
  tags,
  onRemove,
  isTranslationMode = false,
}: {
  tags: string[];
  onRemove: (tag: string) => void;
  isTranslationMode?: boolean;
}) => (
  <InlineStack gap="200">
    {tags.map((tag) => (
      <Tag key={tag} onRemove={() => !isTranslationMode && onRemove(tag)}>
        {tag}
      </Tag>
    ))}
  </InlineStack>
);

export default NetTermTagList;
