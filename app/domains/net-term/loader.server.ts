import { type LoaderFunctionArgs } from "@remix-run/node";
import prisma from "~/services/db.server";
import { authenticate } from "~/services/shopify.server";
import { getNetTermById } from "./service.server";
import { getTranslationData } from "~/services/b2b-translation.server";
import { findStorePublicLanguages } from "~/services/shopify-markets.server";

export async function loader({ request, params }: LoaderFunctionArgs) {
  const { admin, session } = await authenticate.admin(request);

  const id = params.id;
  const url = new URL(request.url);
  const duplicate = url.searchParams.get("duplicate");
  const isDuplicate = duplicate === "true";

  if (id && id !== "new") {
    const shopLocales = await findStorePublicLanguages(admin);

    const [graphqlData, netTerm, merchant, netTermTranslationData] = await Promise.all([
      getGraphqlData(admin.graphql),
      getNetTermById(+id, session.shop),
      prisma.merchant.findUnique({
        where: {
          shop: session.shop,
        },
        select: {
          netTermSettingCount: true,
        },
      }),
      id === "new"
        ? null
        : getTranslationData(session.shop, String(id), "net_term"),
    ]);

    return {
      graphqlData,
      action: isDuplicate ? "create" : "update",
      netTerm: isDuplicate
        ? {
            ...netTerm,
            name: netTerm?.name + " (Copy)",
          }
        : netTerm,
      isDuplicate,
      merchant,
      netTermTranslationData,
      shopLocales: shopLocales || null,
      storeName: session.shop,
    };
  }

  const shopLocales = await findStorePublicLanguages(admin);

  const [graphqlData, merchant] = await Promise.all([
    getGraphqlData(admin.graphql),
    prisma.merchant.findUnique({
      where: {
        shop: session.shop,
      },
      select: {
        netTermSettingCount: true,
      },
    }),
  ]);

  return {
    graphqlData,
    action: "create",
    merchant,
    shopLocales: shopLocales || null,
    storeName: session.shop,
  };
}

async function getGraphqlData(graphql: any) {
  const response = await graphql(`
    query GetData {
      shop {
        currencyCode
      }
    }
  `);

  const data = await response.json();

  return data.data;
}
