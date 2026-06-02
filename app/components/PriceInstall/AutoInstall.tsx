import { useFetcher } from "@remix-run/react";
import {
  Banner,
  BlockStack,
  Button,
  Card,
  Select,
  Text,
} from "@shopify/polaris";
import { AlertTriangleIcon } from "@shopify/polaris-icons";
import { useField } from "@shopify/react-form";
import { useEffect, useState } from "react";
import Loading from "../Loading";

interface Theme {
  created_at: string;
  id: number;
  name: string;
  previewable: boolean;
  processing: boolean;
  role: string;
  theme_store_id?: any;
  updated_at: string;
  admin_graphql_api_id: string;
  compatibility: boolean;
  installed: boolean;
}

export default function AutoInstall() {
  const fetcher = useFetcher();

  const [loadingGetThemes, setLoadingGetThemes] = useState(false);
  const [selectedTheme, setSelectedTheme] = useState<Theme>();
  const [themes, setThemes] = useState<Theme[]>([]);

  const showWarning = useField<boolean>(true);

  useEffect(() => {
    const getThemes = async () => {
      try {
        setLoadingGetThemes(true);
        const { themes: themesData } = await (
          await fetch(`/api/admin/price-install?action=getThemesCompatibility`)
        ).json();
        if (themesData) {
          const compatibleThemes = themesData.filter(
            (i: any) => i.compatibility,
          );
          setThemes(compatibleThemes);
          const selectedTheme =
            compatibleThemes.find((i: any) => i.role === "main") ||
            compatibleThemes[0];
          if (selectedTheme) {
            setSelectedTheme(selectedTheme);
          }
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoadingGetThemes(false);
      }
    };
    getThemes();
  }, []);

  function renderContactSupport() {
    return (
      <Button
        variant="plain"
        onClick={() => {
          const Beacon = (window as any).Beacon;
          Beacon("open");
        }}
      >
        Contact support
      </Button>
    );
  }

  function handleAutomaticInstall() {
    fetcher.submit(
      {
        action: "installAuto",
        data: {
          themeId: selectedTheme?.id as number,
        },
      },
      {
        action: "/api/admin/price-install",
        method: "post",
        encType: "application/json",
      },
    );
  }
  useEffect(() => {
    if (!fetcher.data) return;
    if ((fetcher.data as any)?.success) {
      shopify.toast.show("Module installed");

      setThemes((themes) => {
        return themes.map((theme) => {
          if (theme.id === selectedTheme?.id) {
            return {
              ...theme,
              installed: true,
            };
          }
          return theme;
        });
      });
      setSelectedTheme((selectedTheme) => {
        return selectedTheme
          ? {
              ...selectedTheme,
              installed: true,
            }
          : selectedTheme;
      });
    } else
      shopify.toast.show(
        (fetcher.data as any)?.message || "Module install failed",
      );
  }, [fetcher.data]);

  return (
    <div className="m-auto w-full h-full relative">
      <div className={`${loadingGetThemes ? "opacity-50 px-4 py-4" : ""}`}>
        <Card roundedAbove="xs">
          <BlockStack gap="600">
            <BlockStack gap="200">
              {showWarning.value && (
                <Banner
                  icon={AlertTriangleIcon}
                  tone="warning"
                  onDismiss={() => {
                    showWarning.onChange(false);
                  }}
                >
                  <p>
                    If your store has already installed the code and works well,
                    you should not take this action as sometimes it might cause
                    incompatibility.
                  </p>
                </Banner>
              )}

              <BlockStack gap="100">
                <Text as="p" variant="headingSm" fontWeight="medium">
                  Choose theme to install code
                </Text>

                <div className="flex flex-wrap items-end gap-2">
                  <div className="flex-grow">
                    <Select
                      labelInline={true}
                      disabled={fetcher.state === "submitting"}
                      label="Theme"
                      options={themes.map((theme) => ({
                        label:
                          theme.name +
                          (theme.role === "main" ? " (Live theme)" : ""),
                        value: theme.id?.toString(),
                        disabled: !theme?.compatibility,
                      }))}
                      onChange={(value) => {
                        const selectedTheme = themes.find(
                          (i) => i.id === Number(value),
                        );

                        setSelectedTheme(selectedTheme);
                      }}
                      value={selectedTheme?.id?.toString()}
                    />
                  </div>
                  <span>
                    <Button
                      size="large"
                      disabled={selectedTheme?.installed === true}
                      variant="primary"
                      loading={fetcher.state !== "idle"}
                      onClick={handleAutomaticInstall}
                    >
                      {selectedTheme?.installed ? "Installed" : "Install"}
                    </Button>
                  </span>
                </div>

                <Text as="p" variant="bodyMd" tone="subdued">
                  The auto-installation mechanism can be run correctly only on
                  free themes.
                </Text>
              </BlockStack>
            </BlockStack>

            <Text as="h2" variant="bodyMd">
              <span className="font-medium">Note:</span> If the function does
              not work properly on the storefront, please{" "}
              {renderContactSupport()}
            </Text>
          </BlockStack>
        </Card>
      </div>

      {loadingGetThemes && <Loading text="Checking themes compatible..." />}
    </div>
  );
}
