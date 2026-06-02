import { BlockStack, Button, Collapsible, InlineStack, Text } from "@shopify/polaris";
import { ChevronDownIcon, ChevronUpIcon } from "@shopify/polaris-icons";
import { useState, useEffect } from "react";
import TranslationBadgeTextField from "./TranslationBadgeTextField";
import { getB2BBadges } from "../utils/getBadgesForB2B";

export default function CampaignPricing({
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
  const [openSections, setOpenSections] = useState<Record<number, boolean>>(() => {
    const items = Array.isArray(translate?.[language]?.campaignPricing) ? translate?.[language]?.campaignPricing : [];
    try {
      return Object.fromEntries(items.map((_: any, idx: number) => [idx, true]));
    } catch (e) {
      console.warn("[CampaignPricing] failed to init openSections", { language, items, error: e });
      return {} as Record<number, boolean>;
    }
  });

  // Listen for force open section events
  useEffect(() => {
    const handleForceOpenSection = (event: CustomEvent) => {
      const { tab, section } = event.detail;
      if (tab === "campaign-pricing" && typeof section === "number") {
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

  return (
    <>
      {translate?.[language]?.campaignPricing?.map((i: any, index: number) => {
        return (
          <BlockStack gap={"300"} key={index}>
            <InlineStack align="space-between">
              <Text as="h2" variant="headingSm">
                {i.name}
              </Text>
              <Button
                variant="tertiary"
                icon={openSections[index] ? ChevronUpIcon : ChevronDownIcon}
                accessibilityLabel="Displays detail content"
                onClick={() => {
                  setOpenSections((prev) => ({
                    ...prev,
                    [index]: !prev[index],
                  }));
                }}
                ariaControls={`collapse-campaign-pricing-${index}`}
              ></Button>
            </InlineStack>
            <Collapsible id={`collapse-campaign-pricing-${index}`} open={!!openSections[index]}>
              <BlockStack gap={"200"}>
                <BlockStack gap={"400"}>
                  <div id={`field-${language}-campaignPricing-${index}-discountRange`}>
                    {(() => {
                      const fieldName = `translations.${language}.campaignPricing.${index}.discountRange`;
                      const customError = validationErrors[fieldName];
                      const badges = getB2BBadges("campaignPricing", "discountRange");
                      const value = i?.discountRange || "";
                      return (
                        <TranslationBadgeTextField
                          label="Discount range"
                          value={value}
                          onChange={(val) => {
                            onChange(`campaignPricing.${index}.discountRange`, val);
                            if (customError && onClearError) onClearError(fieldName);
                          }}
                          badges={badges}
                          maxLength={250}
                          multiple={false}
                          disabled={false}
                          error={customError}
                          language={language}
                        />
                      );
                    })()}
                  </div>
                  <div id={`field-${language}-campaignPricing-${index}-unitPrice`}>
                    {(() => {
                      const fieldName = `translations.${language}.campaignPricing.${index}.unitPrice`;
                      const customError = validationErrors[fieldName];
                      const badges = getB2BBadges("campaignPricing", "unitPrice");
                      const value = i?.unitPrice || "";
                      return (
                        <TranslationBadgeTextField
                          label="Unit price"
                          value={value}
                          onChange={(val) => {
                            onChange(`campaignPricing.${index}.unitPrice`, val);
                            if (customError && onClearError) onClearError(fieldName);
                          }}
                          badges={badges}
                          maxLength={250}
                          multiple={false}
                          disabled={false}
                          error={customError}
                          language={language}
                        />
                      );
                    })()}
                  </div>
                  <div id={`field-${language}-campaignPricing-${index}-discount`}>
                    {(() => {
                      const fieldName = `translations.${language}.campaignPricing.${index}.discount`;
                      const customError = validationErrors[fieldName];
                      const badges = getB2BBadges("campaignPricing", "discount");
                      const value = i?.discount || "";
                      return (
                        <TranslationBadgeTextField
                          label="Discount"
                          value={value}
                          onChange={(val) => {
                            onChange(`campaignPricing.${index}.discount`, val);
                            if (customError && onClearError) onClearError(fieldName);
                          }}
                          badges={badges}
                          maxLength={250}
                          multiple={false}
                          disabled={false}
                          error={customError}
                          language={language}
                        />
                      );
                    })()}
                  </div>
                </BlockStack>
              </BlockStack>
            </Collapsible>

          </BlockStack>
        );
      })}
    </>
  );
}
