import { BlockStack, Button, Collapsible, Divider, InlineStack, Text } from "@shopify/polaris";
import { ChevronDownIcon, ChevronUpIcon } from "@shopify/polaris-icons";
import { useState, useEffect } from "react";
import TranslationBadgeTextField from "./TranslationBadgeTextField";
import { getB2BBadges } from "../utils/getBadgesForB2B";

// Define section types for better organization
type SectionType =
  | "customerInformation"
  | "orderSummary"
  | "confirmation"
  | "buttonText";

interface SectionConfig {
  id: SectionType;
  title: string;
  fields: string[];
}

const SECTION_CONFIGS: SectionConfig[] = [
  {
    id: "customerInformation",
    title: "Customer information",
    fields: ["contactInformation", "shippingAddress", "shippingMethod","paymentDueOn"],
  },
  {
    id: "orderSummary",
    title: "Order summary",
    fields: [
      "subtotal",
      "discounts",
      "shipping",
      "calculatedAtNextStep",
      "tax",
      "total",
    ],
  },
  {
    id: "confirmation",
    title: "Confirmation",
    fields: ["confirmationHeading", "orderNumberLabel", "confirmationMessage"],
  },
  {
    id: "buttonText",
    title: "Button text",
    fields: ["payLater", "continue", "back", "confirm"],
  },
];

export default function NetTerms({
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
  const [openSections, setOpenSections] = useState<Record<string, boolean>>(
    () => {
      const initialSections: Record<string, boolean> = {};
      SECTION_CONFIGS.forEach((section) => {
        initialSections[section.id] = true; // All sections open by default
      });
      return initialSections;
    },
  );

  // Listen for force open section events
  useEffect(() => {
    const handleForceOpenSection = (event: CustomEvent) => {
      const { tab, section } = event.detail;
      if (tab === "net-terms" && typeof section === "string") {
        setOpenSections((prev) => ({
          ...prev,
          [section]: true,
        }));
      }
    };

    window.addEventListener(
      "forceOpenSection",
      handleForceOpenSection as EventListener,
    );
    return () => {
      window.removeEventListener(
        "forceOpenSection",
        handleForceOpenSection as EventListener,
      );
    };
  }, []);

  // Helper function to render a field
  const renderField = (
    netTermIndex: number,
    fieldName: string,
    label: string,
    maxLength: number = 250,
    multiple: boolean = false,
  ) => {
    return (
      <div id={`field-${language}-netTerms-${netTermIndex}-${fieldName}`}>
        {(() => {
          const fullFieldName = `translations.${language}.netTerms.${netTermIndex}.${fieldName}`;
          const customError = validationErrors[fullFieldName];
          const badges = getB2BBadges("netTerms", fieldName);
          const value = translate?.[language]?.netTerms?.[netTermIndex]?.[fieldName] || "";
          return (
            <TranslationBadgeTextField
              label={label}
              value={value}
              onChange={(val) => {
                onChange(`netTerms.${netTermIndex}.${fieldName}`, val);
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
  const renderSection = (netTermIndex: number, section: SectionConfig) => {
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
            ariaControls={`collapse-${section.id}-${netTermIndex}`}
          />
        </InlineStack>
        <Collapsible
          id={`collapse-${section.id}-${netTermIndex}`}
          open={isOpen}
        >
          <BlockStack gap="200">
            {section.fields.map((fieldName) => {
              // Map field names to their display labels
              const fieldLabels: Record<
                string,
                { label: string; maxLength: number; multiple: boolean }
              > = {
                contactInformation: {
                  label: "Contact information",
                  maxLength: 250,
                  multiple: false,
                },
                shippingAddress: {
                  label: "Shipping address",
                  maxLength: 250,
                  multiple: false,
                },
                shippingMethod: {
                  label: "Shipping method",
                  maxLength: 250,
                  multiple: false,
                },
                subtotal: {
                  label: "Subtotal",
                  maxLength: 250,
                  multiple: false,
                },
                discounts: {
                  label: "Discounts",
                  maxLength: 250,
                  multiple: false,
                },
                shipping: {
                  label: "Shipping",
                  maxLength: 250,
                  multiple: false,
                },
                calculatedAtNextStep: {
                  label: "Calculated at next step",
                  maxLength: 250,
                  multiple: false,
                },
                tax: { label: "Tax", maxLength: 250, multiple: false },
                total: { label: "Total", maxLength: 250, multiple: false },
                confirmationHeading: {
                  label: "Confirmation heading",
                  maxLength: 250,
                  multiple: false,
                },
                orderNumberLabel: {
                  label: "Order number label",
                  maxLength: 250,
                  multiple: false,
                },
                confirmationMessage: {
                  label: "Confirmation message",
                  maxLength: 250,
                  multiple: false,
                },
                payLater: {
                  label: "Pay Later",
                  maxLength: 250,
                  multiple: false,
                },
                continue: {
                  label: "Continue",
                  maxLength: 250,
                  multiple: false,
                },
                back: { label: "Back", maxLength: 250, multiple: false },
                confirm: { label: "Confirm", maxLength: 250, multiple: false },
                paymentDueOn: {
                  label: "Your payment is due on",
                  maxLength: 250,
                  multiple: false,
                },
              };

              const fieldConfig = fieldLabels[fieldName];
              if (!fieldConfig) return null;

              return renderField(
                netTermIndex,
                fieldName,
                fieldConfig.label,
                fieldConfig.maxLength,
                fieldConfig.multiple,
              );
            })}
          </BlockStack>
        </Collapsible>
      </BlockStack>
    );
  };


  // If there are multiple netTerms items, render sections only for the first one
  // or render all sections once if the data structure is different
  const netTermsData = translate?.[language]?.netTerms;

  if (!netTermsData || netTermsData.length === 0) {
    return <div>No net terms data available</div>;
  }

  // Render sections only once, using the first netTerms item as the base
  const baseNetTermIndex = 0;

  return (
    <BlockStack gap="300">
      <BlockStack gap="200">
        {SECTION_CONFIGS.map((section, sectionIndex) => (
          <div key={section.id}>
            {renderSection(baseNetTermIndex, section)}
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
}
