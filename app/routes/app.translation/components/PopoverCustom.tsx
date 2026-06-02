import { Button, Checkbox, Icon, Popover, Text } from "@shopify/polaris";
import { PlusIcon } from "@shopify/polaris-icons";
import type { IPublicLanguagues } from "~/services/shopify-markets.server";

export const PopoverCustom = ({
  locales,
  openPopover,
  setOpenPopover,
  selectedLanguages,
  onChangeSelectedLanguages,
  setActiveLanguage,
  storeName,
  disabled,
}: {
  locales: IPublicLanguagues[] | null;
  openPopover: boolean;
  setOpenPopover: (open: boolean) => void;
  selectedLanguages: string[];
  onChangeSelectedLanguages: (langs: string[]) => void | Promise<void>;
  setActiveLanguage: (lang: string) => void;
  storeName: string;
  disabled?: boolean;
}) => {

  // Filter out primary languages (they are shown as "Default" and shouldn't appear in popover)
  const nonPrimaryLocales = locales?.filter((locale: any) => !locale.primary) || [];

  // Debug logs


  return (
    <Popover
      active={openPopover}
      activator={
        <button
          className={`${openPopover ? "bg-[#0000000d]" : ""} flex bg-none border-none outline-0 hover:bg-[#0000000d] active:bg-[#00000014] w-8 py-1 px-1 rounded-lg ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
          onClick={(e) => {
            if (disabled) {
              e.preventDefault();
              e.stopPropagation();
              return;
            }
            setOpenPopover(!openPopover);
          }}
          title="Add language"
          aria-disabled={disabled ? "true" : undefined}
          tabIndex={disabled ? -1 : 0}
        >
          <Icon source={PlusIcon} tone="base" />
        </button>
      }
      autofocusTarget="first-node"
      preferredAlignment="left"
      onClose={() => setOpenPopover(!openPopover)}
    >
      <div className="bg-white rounded-[12px] shadow-[0px_4px_6px_-2px_rgba(26,26,26,0.2)] p-[6px] min-w-[200px]">
        {(() => {
          const allSelected = selectedLanguages.length === nonPrimaryLocales.length && nonPrimaryLocales.length > 0;
          return (
            <div className="flex flex-col gap-1">
              <div className="flex gap-2 items-center">
                <Button
                  size="slim"
                  disabled={nonPrimaryLocales?.length < 1}
                  onClick={() => {
                    if (nonPrimaryLocales?.length < 1) return;
                    const allSelected = selectedLanguages.length === nonPrimaryLocales.length && nonPrimaryLocales.length > 0;
                    const newValues = allSelected ? [] : nonPrimaryLocales.map((i: any) => i.locale);
                    onChangeSelectedLanguages(newValues);
                    setOpenPopover(false);
                    setActiveLanguage("Default");
                  }}
                >
                  {allSelected ? "Deselect all" : "Select all"}
                </Button>
              </div>
              {nonPrimaryLocales?.length < 1 ? (
                <div className="px-1.5 py-0.5">
                  <Text as="p" variant="bodyMd" tone="subdued" fontWeight="medium">
                    No additional language detected
                  </Text>
                </div>
              ) : (
                <div className="flex flex-col text-[13px]">
                  {nonPrimaryLocales.map((locale: any) => {
                    const isSelected = selectedLanguages.includes(locale.locale);
                    return (
                      <div key={locale.locale} className="px-1.5 py-1">
                        <Checkbox
                          label={
                            <Text as="p" variant="bodyMd" fontWeight="medium">
                              {locale.name}
                            </Text>
                          }
                          checked={isSelected}
                          onChange={(checked) => {
                            const newValues = checked
                              ? [...selectedLanguages, locale.locale]
                              : selectedLanguages.filter((lang: string) => lang !== locale.locale);
                            onChangeSelectedLanguages(newValues);
                            setOpenPopover(false);
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
              )}
              <div className="px-0 py-0.5 h-8 flex items-center text-[13px]">
                <button
                  type="button"
                  className="text-[#005bd3] underline hover:text-[#0041a3] transition-colors text-[13px] font-medium bg-transparent border-0 p-0 cursor-pointer"
                  onClick={() => {
                    window.open(`https://admin.shopify.com/store/${storeName.split('.').shift()}/settings/languages`, "_blank");
                  }}
                >
                  Publish new languages
                </button>
              </div>
            </div>
          );
        })()}
      </div>
    </Popover>
  );
};

