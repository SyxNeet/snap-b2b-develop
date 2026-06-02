import type { Session } from "@shopify/shopify-app-remix/server";
import type { Admin } from "~/utils/interface";

export function modifyPriceContainer(input: string): string {
  // Regex to find the <div class="price__container"> element
  const priceContainerRegex = /<div\s+class="price__container"[^>]*>/;

  // Define the new attributes with Liquid conditional logic
  const newAttributes =
    `class="price__container" snap-b2b-product-id="{{ product.id }}" snap-b2b-product-price {% if use_variant %}snap-b2b-variant-price snap-b2b-variant-id="{{ product.selected_or_first_available_variant.id }}" {% endif %}`
      .trim()
      .replace(/\s+/g, " "); // Removes extra whitespace for cleaner output

  // Replace the old <div> opening tag with the new attributes
  return input.replace(priceContainerRegex, `<div ${newAttributes}>`);
}

export async function checkThemCompatibility(
  themeId: number,
  admin: Admin,
  session: Session,
): Promise<boolean> {
  try {
    const settingSchema = JSON.parse(
      (
        await admin.rest.resources.Asset.all({
          session: session,
          theme_id: themeId,
          asset: { key: "config/settings_schema.json" },
          fields: "key,value",
        })
      ).data[0].value || "",
    );
    const themeName = settingSchema.find(
      (setting: any) => (setting.name = "theme_info"),
    )["theme_name"];

    const listFreeThemeNames = [
      "Trade",
      "Spotlight",
      "Refresh",
      "Craft",
      "Sense",
      "Origin",
      "Ride",
      "Taste",
      "Studio",
      "Publisher",
      "Crave",
      "Dawn",
      "Colorblock",
    ];
    return listFreeThemeNames.includes(themeName);
  } catch (error) {
    console.error("Error get theme name", error);
    return false;
  }
}

export async function getThemeAsset({
  admin,
  session,
  themeId,
  key,
}: {
  admin: Admin;
  session: Session;
  themeId: number;
  key: string;
}) {
  try {
    return (
      await admin.rest.resources.Asset.all({
        session: session,
        theme_id: themeId,
        asset: { key },
        fields: "key,value",
      })
    ).data[0];
  } catch (error) {
    console.error("Error get asset", error);
    return null;
  }
}
