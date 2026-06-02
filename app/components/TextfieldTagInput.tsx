import {
  Autocomplete,
  BlockStack,
  Icon,
  InlineStack,
  Tag,
} from "@shopify/polaris";
import { PlusCircleIcon, SearchIcon } from "@shopify/polaris-icons";
import { useCallback, useEffect, useState } from "react";

interface Props {
  value: string[];
  errorMessage?: string;
  labelHidden?: boolean;
  onAddTag: (tag: string) => void;
  onRemoveTag: (tag: string) => void;
}

const TextfieldTagInput = ({
  value,
  onAddTag,
  onRemoveTag,
  errorMessage,
  labelHidden = false,
}: Props) => {
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [tagList, setTagList] = useState<any[]>([]);
  const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout | null>(
    null,
  );

  const verticalContentMarkup =
    value.length > 0 ? (
      <InlineStack gap="050">
        {value.map((option) => {
          return (
            <Tag key={option} onRemove={() => onRemoveTag(option)}>
              {option}
            </Tag>
          );
        })}
      </InlineStack>
    ) : null;

  // Fetch tags from API with debouncing
  const fetchTags = useCallback(async (searchTerm: string) => {
    if (searchTerm.trim().length === 0) {
      setTagList([]);
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("/api/shop/customer-tags");
      const data = await response.json();

      // Filter tags that match the search term
      const filteredTags = data.data.filter((tag: any) =>
        tag.label.toLowerCase().includes(searchTerm.toLowerCase()),
      );

      setTagList(filteredTags);
    } catch (error) {
      console.error("Error fetching tags:", error);
      setTagList([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Handle input change with debouncing
  const handleInputChange = useCallback(
    (newValue: string) => {
      setInputValue(newValue);

      // Clear existing timeout
      if (searchTimeout) {
        clearTimeout(searchTimeout);
      }

      // Set new timeout for debounced search
      const timeout = setTimeout(() => {
        fetchTags(newValue);
      }, 300); // 300ms debounce

      setSearchTimeout(timeout);
    },
    [searchTimeout, fetchTags],
  );

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (searchTimeout) {
        clearTimeout(searchTimeout);
      }
    };
  }, [searchTimeout]);

  const textField = (
    <Autocomplete.TextField
      onChange={handleInputChange}
      label="Tags"
      value={inputValue}
      prefix={<Icon source={SearchIcon} />}
      autoComplete="off"
      labelHidden={labelHidden}
      error={errorMessage}
      onBlur={() => {
        setInputValue(inputValue.trim());
      }}
    />
  );
  return (
    <BlockStack gap="100">
      <Autocomplete
        actionBefore={
          inputValue.trim() !== ""
            ? {
                accessibilityLabel: "Action label",
                content: "Add " + inputValue,
                icon: PlusCircleIcon,
                onAction: () => {
                  if (inputValue.trim() !== "") {
                    onAddTag(inputValue.trim());
                    setInputValue("");
                    setTagList([]);

                    // Dispatch click event to handle specific UI behavior
                    const x = 0;
                    const y = 100;

                    const event = new MouseEvent("click", {
                      clientX: x,
                      clientY: y,
                      bubbles: true,
                      cancelable: true,
                      view: window,
                    });

                    document.dispatchEvent(event);
                  }
                },
              }
            : undefined
        }
        options={tagList}
        selected={[]}
        onSelect={([selected]) => {
          onAddTag(selected);
          setInputValue("");
          setTagList([]);
        }}
        loading={isLoading}
        textField={textField}
        allowMultiple={false}
      />
      {verticalContentMarkup}
    </BlockStack>
  );
};

export default TextfieldTagInput;
