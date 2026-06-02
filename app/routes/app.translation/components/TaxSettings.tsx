import {
  BlockStack,
  Button,
  Collapsible,
  Divider,
  InlineStack,
  Text,
} from "@shopify/polaris";
import { ChevronDownIcon, ChevronUpIcon } from "@shopify/polaris-icons";
import { useState, useEffect } from "react";
import TranslationBadgeTextField from "./TranslationBadgeTextField";
import { getB2BBadges } from "../utils/getBadgesForB2B";

export default function TaxSettings({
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
  const [openSections, setOpenSections] = useState<Record<number, boolean>>(
    () => {
      const items = Array.isArray(translate?.[language]?.taxSettings)
        ? translate?.[language]?.taxSettings
        : [];
      return Object.fromEntries(
        items.map((_: any, idx: number) => [idx, true]),
      );
    },
  );

  // Listen for force open section events
  useEffect(() => {
    const handleForceOpenSection = (event: CustomEvent) => {
      const { tab, section } = event.detail;
      if (tab === "tax-settings" && typeof section === "number") {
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

  return (
    <>
      {translate?.[language]?.taxSettings?.map((i: any, index: number) => {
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
                ariaControls={`collapse-tax-settings-${index}`}
              ></Button>
            </InlineStack>
            <Collapsible
              id={`collapse-tax-settings-${index}`}
              open={!!openSections[index]}
            >
              <BlockStack gap={"200"}>
                <BlockStack gap={"400"}>
                  {/* Price display texts */}
                  <div
                    id={`field-${language}-taxSettings-${index}-priceExcludeTax`}
                  >
                    {(() => {
                      const fieldName = `translations.${language}.taxSettings.${index}.priceExcludeTax`;
                      const customError = validationErrors[fieldName];
                      const badges = getB2BBadges(
                        "taxSettings",
                        "priceExcludeTax",
                      );
                      const value =
                        translate?.[language]?.taxSettings?.[index]
                          ?.priceExcludeTax || "";
                      return (
                        <TranslationBadgeTextField
                          label="Price exclude tax format"
                          value={value}
                          onChange={(val) => {
                            onChange(
                              `taxSettings.${index}.priceExcludeTax`,
                              val,
                            );
                            if (customError && onClearError)
                              onClearError(fieldName);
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

                  <div
                    id={`field-${language}-taxSettings-${index}-priceIncludeTax`}
                  >
                    {(() => {
                      const fieldName = `translations.${language}.taxSettings.${index}.priceIncludeTax`;
                      const customError = validationErrors[fieldName];
                      const badges = getB2BBadges(
                        "taxSettings",
                        "priceIncludeTax",
                      );
                      const value =
                        translate?.[language]?.taxSettings?.[index]
                          ?.priceIncludeTax || "";
                      return (
                        <TranslationBadgeTextField
                          label="Price include tax"
                          value={value}
                          onChange={(val) => {
                            onChange(
                              `taxSettings.${index}.priceIncludeTax`,
                              val,
                            );
                            if (customError && onClearError)
                              onClearError(fieldName);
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

                  <div className="py-2">
                    <Divider />
                  </div>
                  {/* Tax exemption texts (share same taxSettings item) */}
                  <Text as="h3" variant="headingSm">
                    Tax exemption form
                  </Text>
                  <div
                    id={`field-${language}-taxSettings-${index}-taxExemption`}
                  >
                    {(() => {
                      const fieldName = `translations.${language}.taxSettings.${index}.taxExemption`;
                      const customError = validationErrors[fieldName];
                      const badges = getB2BBadges(
                        "taxSettings",
                        "taxExemption",
                      );
                      const value =
                        translate?.[language]?.taxSettings?.[index]
                          ?.taxExemption || "";
                      return (
                        <TranslationBadgeTextField
                          label="Tax exemption title"
                          value={value}
                          onChange={(val) => {
                            onChange(`taxSettings.${index}.taxExemption`, val);
                            if (customError && onClearError)
                              onClearError(fieldName);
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

                  <div
                    id={`field-${language}-taxSettings-${index}-taxExemptionSubtitle`}
                  >
                    {(() => {
                      const fieldName = `translations.${language}.taxSettings.${index}.taxExemptionSubtitle`;
                      const customError = validationErrors[fieldName];
                      const badges = getB2BBadges(
                        "taxSettings",
                        "taxExemptionSubtitle",
                      );
                      const value =
                        translate?.[language]?.taxSettings?.[index]
                          ?.taxExemptionSubtitle || "";
                      return (
                        <TranslationBadgeTextField
                          label="Tax exemption subtitle"
                          value={value}
                          onChange={(val) => {
                            onChange(
                              `taxSettings.${index}.taxExemptionSubtitle`,
                              val,
                            );
                            if (customError && onClearError)
                              onClearError(fieldName);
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

                  <div
                    id={`field-${language}-taxSettings-${index}-taxExemptionVatPlaceholder`}
                  >
                    {(() => {
                      const fieldName = `translations.${language}.taxSettings.${index}.taxExemptionVatPlaceholder`;
                      const customError = validationErrors[fieldName];
                      const badges = getB2BBadges(
                        "taxSettings",
                        "taxExemptionVatPlaceholder",
                      );
                      const value =
                        translate?.[language]?.taxSettings?.[index]
                          ?.taxExemptionVatPlaceholder || "";
                      return (
                        <TranslationBadgeTextField
                          label="VAT input placeholder (required)"
                          value={value}
                          onChange={(val) => {
                            onChange(
                              `taxSettings.${index}.taxExemptionVatPlaceholder`,
                              val,
                            );
                            if (customError && onClearError)
                              onClearError(fieldName);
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

                  <div
                    id={`field-${language}-taxSettings-${index}-taxExemptionVatPlaceholderOptional`}
                  >
                    {(() => {
                      const fieldName = `translations.${language}.taxSettings.${index}.taxExemptionVatPlaceholderOptional`;
                      const customError = validationErrors[fieldName];
                      const badges = getB2BBadges(
                        "taxSettings",
                        "taxExemptionVatPlaceholderOptional",
                      );
                      const value =
                        translate?.[language]?.taxSettings?.[index]
                          ?.taxExemptionVatPlaceholderOptional || "";
                      return (
                        <TranslationBadgeTextField
                          label="VAT input placeholder (optional)"
                          value={value}
                          onChange={(val) => {
                            onChange(
                              `taxSettings.${index}.taxExemptionVatPlaceholderOptional`,
                              val,
                            );
                            if (customError && onClearError)
                              onClearError(fieldName);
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

                  <div
                    id={`field-${language}-taxSettings-${index}-taxExemptionValidated`}
                  >
                    {(() => {
                      const fieldName = `translations.${language}.taxSettings.${index}.taxExemptionValidated`;
                      const customError = validationErrors[fieldName];
                      const badges = getB2BBadges(
                        "taxSettings",
                        "taxExemptionValidated",
                      );
                      const value =
                        translate?.[language]?.taxSettings?.[index]
                          ?.taxExemptionValidated || "";
                      return (
                        <TranslationBadgeTextField
                          label="VAT validated success message"
                          value={value}
                          onChange={(val) => {
                            onChange(
                              `taxSettings.${index}.taxExemptionValidated`,
                              val,
                            );
                            if (customError && onClearError)
                              onClearError(fieldName);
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

                  <div
                    id={`field-${language}-taxSettings-${index}-taxExemptionVatRequired`}
                  >
                    {(() => {
                      const fieldName = `translations.${language}.taxSettings.${index}.taxExemptionVatRequired`;
                      const customError = validationErrors[fieldName];
                      const badges = getB2BBadges(
                        "taxSettings",
                        "taxExemptionVatRequired",
                      );
                      const value =
                        translate?.[language]?.taxSettings?.[index]
                          ?.taxExemptionVatRequired || "";
                      return (
                        <TranslationBadgeTextField
                          label="VAT required error message"
                          value={value}
                          onChange={(val) => {
                            onChange(
                              `taxSettings.${index}.taxExemptionVatRequired`,
                              val,
                            );
                            if (customError && onClearError)
                              onClearError(fieldName);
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
