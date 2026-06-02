import {
  json,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
} from "@remix-run/node";
import { type OtherSettings } from "~/interfaces/merchant";
import prisma from "~/services/db.server";
import { sendEmail } from "~/services/mail.server";
import {
  getMerchantByShop,
  updateInstalledThemeIds,
} from "~/services/merchant.server";
import {
  checkThemCompatibility,
  getThemeAsset,
  modifyPriceContainer,
} from "~/services/pricing-install.server";
import { authenticate } from "~/services/shopify.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session, admin } = await authenticate.admin(request);

  const searchParams = new URL(request.url).searchParams;
  const action = searchParams.get("action");
  switch (action) {
    case "getThemesCompatibility":
      try {
        const themesData = (
          await admin.rest.resources.Theme.all({
            session: session,
          })
        ).data.filter((theme) => theme.id && theme.role !== "demo");

        const merchant = await getMerchantByShop(session.shop);
        const installedThemeIds =
          (merchant.otherSettings as unknown as OtherSettings)
            ?.installedThemeIds || [];

        // prevent rate limit
        const themes = [];
        for (const theme of themesData) {
          themes.push({
            ...theme,
            compatibility: await checkThemCompatibility(
              theme.id as number,
              admin,
              session,
            ),
            installed: installedThemeIds.includes(theme.id ?? -1),
          });
        }

        return {
          themes,
        };
      } catch (error) {
        return json(
          {
            themes: [],
            error:
              error instanceof Error ? error.message : JSON.stringify(error),
          },
          { status: 400 },
        );
      }
    case "getThemes":
      try {
        const [themes, merchantEmail] = await Promise.all([
          (
            await admin.rest.resources.Theme.all({
              session: session,
            })
          ).data.filter((theme) => theme.id && theme.role !== "demo"),
          (
            await prisma.merchant.findUnique({
              where: {
                shop: session.shop,
              },
            })
          )?.email,
        ]);

        return {
          themes,
          merchantEmail,
        };
      } catch (error) {
        return json(
          {
            themes: [],
            error:
              error instanceof Error ? error.message : JSON.stringify(error),
          },
          { status: 400 },
        );
      }
    case "generateCode":
      try {
        const themes = (
          await admin.rest.resources.Theme.all({
            session: session,
          })
        ).data;
        const mainTheme = themes.find((theme) => theme.role === "main");

        const allResources = (
          await admin.rest.resources.Asset.all({
            session: session,
            theme_id: mainTheme?.id,
            fields: "key",
          })
        ).data;

        const checkResourceKeys = [
          "snippets/price.liquid",
          "snippets/cart-drawer.liquid",
          "sections/main-cart-footer.liquid",
          "sections/main-cart-items.liquid",

          "snippets/product-form.liquid",
          "snippets/product-item.liquid",
          "snippets/product-meta.liquid",
          "sections/cart-template.liquid",
          "snippets/cart-items.liquid",
        ];
        const existResourceKeys = checkResourceKeys.filter((key) =>
          allResources.find((item) => item.key === key),
        );
        const hasSearchTemplate = allResources.find(
          (item) => item.key === "templates/search.snap-b2b.liquid",
        );

        const resources = await Promise.all(
          [
            ...existResourceKeys,
            ...(hasSearchTemplate ? ["templates/search.snap-b2b.liquid"] : []),
          ].map(
            async (key) =>
              (
                await admin.rest.resources.Asset.all({
                  session: session,
                  theme_id: mainTheme?.id,
                  asset: { key },
                  fields: "key,value",
                })
              ).data[0],
          ),
        );

        if (!hasSearchTemplate)
          resources.push({
            key: "templates/search.snap-b2b.liquid",
            value: "",
          } as any);
        return { files: resources, success: true };
      } catch (error) {
        return json(
          {
            files: [],
            success: false,
            error:
              error instanceof Error ? error.message : JSON.stringify(error),
          },
          { status: 400 },
        );
      }
  }
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session, admin } = await authenticate.admin(request);
  const { action, data } = (await request.json()) || {};

  switch (action) {
    case "generateCode":
      try {
        const themes = (
          await admin.rest.resources.Theme.all({
            session: session,
          })
        ).data;
        const mainTheme = themes.find((theme) => theme.role === "main");

        const allResources = (
          await admin.rest.resources.Asset.all({
            session: session,
            theme_id: mainTheme?.id,
            fields: "key",
          })
        ).data;

        const checkResourceKeys = [
          "snippets/price.liquid",
          "snippets/cart-drawer.liquid",
          "sections/main-cart-footer.liquid",
          "sections/main-cart-items.liquid",

          "snippets/product-form.liquid",
          "snippets/product-item.liquid",
          "snippets/product-meta.liquid",
          "sections/cart-template.liquid",
          "snippets/cart-items.liquid",
        ];
        const existResourceKeys = checkResourceKeys.filter((key) =>
          allResources.find((item) => item.key === key),
        );
        const hasSearchTemplate = allResources.find(
          (item) => item.key === "templates/search.snap-b2b.liquid",
        );

        const resources = await Promise.all(
          [
            ...existResourceKeys,
            ...(hasSearchTemplate ? ["templates/search.snap-b2b.liquid"] : []),
          ].map(
            async (key) =>
              (
                await admin.rest.resources.Asset.all({
                  session: session,
                  theme_id: mainTheme?.id,
                  asset: { key },
                  fields: "key,value",
                })
              ).data[0],
          ),
        );

        if (!hasSearchTemplate)
          resources.push({
            key: "templates/search.snap-b2b.liquid",
            value: "",
          } as any);
        return { files: resources, success: true };
      } catch (error) {
        return json(
          {
            files: [],
            success: false,
            error:
              error instanceof Error ? error.message : JSON.stringify(error),
          },
          {
            status: 400,
          },
        );
      }

    case "installAuto":
      try {
        const snippetsPriceLiquid = await getThemeAsset({
          admin,
          themeId: data.themeId,
          session,
          key: "snippets/price.liquid",
        });

        if (snippetsPriceLiquid?.value) {
          const newContent = modifyPriceContainer(snippetsPriceLiquid.value);
          const asset = new admin.rest.resources.Asset({ session: session });
          asset.theme_id = data.themeId;
          asset.key = "snippets/price.liquid";
          asset.value = newContent;
          await asset.save({
            update: true,
          });
        }

        await updateInstalledThemeIds(session.shop, data.themeId);

        return { success: true };
      } catch (error) {
        return json(
          {
            success: false,
            error:
              error instanceof Error ? error.message : JSON.stringify(error),
          },
          { status: 400 },
        );
      }

    case "contactSupport":
      try {
        sendEmail({
          from: "noreply@gmail.com",
          to: "help@wizzcommerce.io",
          replyTo: data.email,
          subject: "Need help with install b2b pricing",
          html: generateContactEmail({ ...data, shop: session.shop }),
        });
        return { success: true };
      } catch (error) {
        return json(
          {
            success: false,
            error:
              error instanceof Error ? error.message : JSON.stringify(error),
          },
          {
            status: 400,
          },
        );
      }
  }
};

const generateContactEmail = ({
  shop,
  theme,
  collaboratorCode,
}: {
  shop: string;
  theme: {
    name: string;
    id: string;
  };
  collaboratorCode?: string;
}) => {
  const websiteUrl = `https://${shop}`;
  return `
<!DOCTYPE html>
<html>
  <body>
    <div>
      <p>Dear Snap B2B Team,</p>
      <p>
        I recently installed the Snap B2B app on my shop 
        <strong><a href="${websiteUrl}" target="_blank" rel="noopener noreferrer">${shop}</a></strong>
        and am thrilled with its capabilities—it's a game-changer for B2B pricing! To fully align the
        pricing feature with my website’s theme, I’d like to request custom code integration.
      </p>
      <p>
        My website uses the <strong>${theme.name}</strong> theme with ID <strong>${theme.id}</strong>.
        I’m looking for seamless integration to ensure the pricing displays beautifully across all
        devices.
      </p>
      ${
        collaboratorCode
          ? `To allow your team access for theme customization, I’ve generated a collaborator request code:
      <strong>${collaboratorCode}</strong>.`
          : ""
      }
      <p>Please let me know if you need additional details or if there are any costs involved.</p>
      <p>Thank you for creating such an amazing app! I look forward to your guidance.</p>
      <p>
        Best regards,<br />
        <strong>${shop}</strong><br />
      </p>
    </div>
  </body>
</html>
  `;
};
