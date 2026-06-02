import { BlockStack, Button, Collapsible, Divider, InlineStack, Text } from "@shopify/polaris";
import { ChevronDownIcon, ChevronUpIcon } from "@shopify/polaris-icons";
import { useState, useEffect } from "react";
import TranslationBadgeTextField from "./TranslationBadgeTextField";
import { getB2BBadges } from "../utils/getBadgesForB2B";

// Define section types for better organization
type SectionType = 'search' | 'filterCollection' | 'productInfo' | 'buttonText' | 'notification' | 'messageLimit' | 'elementText';

interface SectionConfig {
  id: SectionType;
  title: string;
  fields: string[];
}

const SECTION_CONFIGS: SectionConfig[] = [
  {
    id: 'search',
    title: 'Search',
    fields: ['searchProduct', 'noResultsTitle', 'noResultsSubtitle'],
  },
  {
    id: 'filterCollection',
    title: 'Filter Collection',
    fields: ['allSpecificProduct', 'allCollections', 'searchCollection'],
  },
  {
    id: 'productInfo',
    title: 'Product info',
    fields: [
      'image',
      'productName',
      'stock',
      'originalPrice',
      'price',
      'productSKU',
      'quantity',
      'selectVariant',
      'variant',
      'cartTotal',
      'total',
    ],
  },
  {
    id: 'buttonText',
    title: 'Button text',
    fields: ['addToCart', 'checkout', 'chooseVariant', 'confirm', 'cancel', 'removeAll', 'previous', 'next'],
  },
  {
    id: 'notification',
    title: 'Notification',
    fields: ['available', 'outOfStock', 'itemsSelected', 'variantsSelected', 'loading',"adding"],
  },
  {
    id: 'messageLimit',
    title: 'Message Limit',
    fields: ['minQuantity', 'maxQuantity', 'minAmount', 'maxAmount'],
  },
  // keep elementText for backward compatibility if any logic depends on it
  // {
  //   id: 'elementText',
  //   title: 'Element text',
  //   fields: [],
  // },
];

export default function QuickOrderForm({
  language,
  values,
  onChange,
  validationErrors = {},
  onClearError,
}: {
  language: string;
  values: any;
  onChange: (fieldPath: string, value: string) => void;
  validationErrors?: Record<string, string>;
  onClearError?: (fieldName: string) => void;
}) {
  const translate = { [language]: values } as any;

  // State for managing collapsible sections
  const [openSections, setOpenSections] = useState<Record<string, boolean>>(() => {
    const initialSections: Record<string, boolean> = {};
    SECTION_CONFIGS.forEach(section => {
      initialSections[section.id] = true; // All sections open by default
    });
    return initialSections;
  });

  // Listen for force open section events
  useEffect(() => {
    const handleForceOpenSection = (event: CustomEvent) => {
      const { tab, section } = event.detail;
      if (tab === "quick-order-form" && typeof section === "string") {
        setOpenSections((prev) => ({
          ...prev,
          [section]: true,
        }));
      }
    };

    window.addEventListener("forceOpenSection", handleForceOpenSection as EventListener);
    return () => {
      window.removeEventListener("forceOpenSection", handleForceOpenSection as EventListener);
    };
  }, []);

  // Helper function to render a field
  const renderField = (quickOrderFormIndex: number, fieldName: string, label: string, maxLength: number = 250, multiple: boolean = false) => {
    return (
      <div id={`field-${language}-quickOrderForm-${quickOrderFormIndex}-${fieldName}`}>
        {(() => {
          const fullFieldName = `translations.${language}.quickOrderForm.${quickOrderFormIndex}.${fieldName}`;
          const customError = validationErrors[fullFieldName];
          const badges = getB2BBadges("quickOrderForm", fieldName);
          const value = translate?.[language]?.quickOrderForm?.[quickOrderFormIndex]?.[fieldName] || "";
          return (
            <TranslationBadgeTextField
              label={label}
              value={value}
              onChange={(val) => {
                onChange(`quickOrderForm.${quickOrderFormIndex}.${fieldName}`, val);
                if (customError && onClearError) onClearError(fullFieldName);
              }}
              badges={badges}
              maxLength={maxLength}
              multiple={multiple}
              disabled={false}
              error={customError}
              language={language}
            />
          );
        })()}
      </div>
    );
  };

  // Helper function to render a collapsible section
  const renderSection = (quickOrderFormIndex: number, section: SectionConfig) => {
    const isOpen = openSections[section.id];

    return (
      <BlockStack gap="200" key={section.id}>
        <InlineStack align="space-between">
          <Text as="h3" variant="headingSm">
            {section.title}
          </Text>
          <Button
            variant="tertiary"
            icon={isOpen ? ChevronUpIcon : ChevronDownIcon}
            accessibilityLabel={`Toggle ${section.title} section`}
            onClick={() => {
              setOpenSections((prev) => ({
                ...prev,
                [section.id]: !prev[section.id],
              }));
            }}
            ariaControls={`collapse-${section.id}-${quickOrderFormIndex}`}
          />
        </InlineStack>
        <Collapsible id={`collapse-${section.id}-${quickOrderFormIndex}`} open={isOpen}>
          <BlockStack gap="200">
            {section.fields.map((fieldName) => {
              // Map field names to their display labels
              const fieldLabels: Record<string, { label: string; maxLength: number; multiple: boolean }> = {
                // Search
                searchProduct: { label: 'Search product', maxLength: 250, multiple: false },
                noResultsTitle: { label: 'No results title', maxLength: 250, multiple: false },
                noResultsSubtitle: { label: 'No results sub title', maxLength: 250, multiple: false },

                // Filter Collection
                allSpecificProduct: { label: 'Specific product', maxLength: 250, multiple: false },
                allCollections: { label: 'All Products', maxLength: 250, multiple: false },
                searchCollection: { label: 'Search collection', maxLength: 250, multiple: false },
                selectCollection: { label: 'Select collection', maxLength: 250, multiple: false },

                // Product info
                image: { label: 'Image', maxLength: 250, multiple: false },
                productName: { label: 'Product name', maxLength: 250, multiple: false },
                stock: { label: 'Stock', maxLength: 250, multiple: false },
                originalPrice: { label: 'Original price', maxLength: 250, multiple: false },
                price: { label: 'Price', maxLength: 250, multiple: false },
                productSKU: { label: 'Product SKU', maxLength: 250, multiple: false },
                quantity: { label: 'Quantity', maxLength: 250, multiple: false },
                selectVariant: { label: 'Select variant', maxLength: 250, multiple: false },
                variant: { label: 'Variant', maxLength: 250, multiple: false },
                cartTotal: { label: 'Cart total', maxLength: 250, multiple: false },
                total: { label: 'Total', maxLength: 250, multiple: false },

                // Button text
                addToCart: { label: 'Add to cart', maxLength: 250, multiple: false },
                checkout: { label: 'Checkout', maxLength: 250, multiple: false },
                chooseVariant: { label: 'Choose variant', maxLength: 250, multiple: false },
                confirm: { label: 'Confirm', maxLength: 250, multiple: false },
                cancel: { label: 'Cancel', maxLength: 250, multiple: false },
                removeAll: { label: 'Remove all', maxLength: 250, multiple: false },
                previous: { label: 'Previous', maxLength: 250, multiple: false },
                next: { label: 'Next', maxLength: 250, multiple: false },

                // Notification
                available: { label: 'Available', maxLength: 250, multiple: false },
                outOfStock: { label: 'Out of stock', maxLength: 250, multiple: false },
                itemsSelected: { label: '{Count} item(s) selected', maxLength: 250, multiple: false },
                variantsSelected: { label: '{Count} variant(s) selected', maxLength: 250, multiple: false },
                loading: { label: 'Loading', maxLength: 250, multiple: false },
                adding: { label: 'Adding...', maxLength: 250, multiple: false },

                // Message limit
                minQuantity: { label: 'You need to buy at least {min}', maxLength: 250, multiple: false },
                maxQuantity: { label: 'You can only buy up to {max}', maxLength: 250, multiple: false },
                minAmount: { label: 'You need to spend at least {min_amount}', maxLength: 250, multiple: false },
                maxAmount: { label: 'You can only spend up to {max_amount}', maxLength: 250, multiple: false },
              };

              const fieldConfig = fieldLabels[fieldName];
              if (!fieldConfig) return null;

              return renderField(
                quickOrderFormIndex,
                fieldName,
                fieldConfig.label,
                fieldConfig.maxLength,
                fieldConfig.multiple
              );
            })}
          </BlockStack>
        </Collapsible>

      </BlockStack>
    );
  };

  return (
    <>
      {translate?.[language]?.quickOrderForm?.map((i: any, index: number) => {
        return (
          <BlockStack gap="300" key={index}>


            <BlockStack gap="200">
              {SECTION_CONFIGS.map((section, sectionIndex) => (
                <div key={section.id}>
                  {renderSection(index, section)}
                  {sectionIndex !== SECTION_CONFIGS.length - 1 && (
                    <div className="py-2">
                      <Divider />
                    </div>
                  )}
                </div>
              ))}
            </BlockStack>
          </BlockStack>
        );
      })}
    </>
  );
}

