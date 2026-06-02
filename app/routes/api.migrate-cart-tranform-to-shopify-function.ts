import { json, type ActionFunctionArgs } from "@remix-run/node";
import {
  getB2BPricingSettings,
  getMerchantAutomaticDiscountAppId,
  updateMerchantAutomaticDiscountAppId,
} from "~/services/b2b-pricing.server";
import prisma from "~/services/db.server";

// Batch size for fetching merchants from database
const FETCH_BATCH_SIZE = 1000;
// Number of merchants to process concurrently
const CONCURRENT_BATCH_SIZE = 100;

export async function loader() {
  try {
    // Get total number of merchants
    const totalMerchants = await prisma.merchant.count();
    let processed = 0;

    console.log(`Starting migration for ${totalMerchants} merchants`);

    // Process merchants in batches
    while (processed < totalMerchants) {
      // Fetch a batch of merchants
      const merchants = await prisma.merchant.findMany({
        skip: processed,
        take: FETCH_BATCH_SIZE,
        select: {
          shop: true,
          id: true,
        },
      });

      // Process merchants in concurrent sub-batches of 100
      for (let i = 0; i < merchants.length; i += CONCURRENT_BATCH_SIZE) {
        const subBatch = merchants.slice(i, i + CONCURRENT_BATCH_SIZE);

        // Process up to 100 merchants concurrently
        const results = await Promise.all(
          subBatch.map(async (merchant) => {
            try {
              const accessToken = await getAccessToken(merchant.shop);
              if (!accessToken) {
                console.error(
                  `No access token found for merchant ${merchant.shop}`,
                );
                return {
                  id: merchant.id,
                  status: "failed",
                  error: "No access token found",
                };
              }

              const b2bPriceSettings = await getB2BPricingSettings(
                merchant.shop,
                true,
              );

              const convertedB2BPriceSettings = b2bPriceSettings.map(
                (setting) => ({
                  id: setting.id,
                  name: setting.name,
                }),
              );

              if (b2bPriceSettings.length > 0) {
                let automaticDiscountAppId =
                  await getMerchantAutomaticDiscountAppId(merchant.shop);

                if (!automaticDiscountAppId) {
                  const functionId = await getDiscountFunctionId(
                    merchant.shop,
                    accessToken,
                  );

                  if (functionId) {
                    const automaticDiscountAppId =
                      await createDiscountAutomaticApp(
                        merchant.shop,
                        accessToken,
                        functionId,
                        convertedB2BPriceSettings,
                      );

                    await updateMerchantAutomaticDiscountAppId(
                      merchant.shop,
                      automaticDiscountAppId,
                    );
                  }
                } else {
                  await updateDiscountAutomaticAppMetafields(
                    merchant.shop,
                    accessToken,
                    automaticDiscountAppId,
                    convertedB2BPriceSettings,
                  );
                }
              }

              return { id: merchant.id, status: "success" };
            } catch (error: any) {
              console.error(
                `Error processing merchant ID ${merchant.id}:`,
                error.message,
              );
              return {
                id: merchant.id,
                status: "failed",
                error: error.message,
              };
            }
          }),
        );

        // Log results for this sub-batch
        results.forEach((result) => {
          if (result.status === "success") {
            console.log(`Processed merchant ID ${result.id}`);
          } else {
            console.log(`Failed merchant ID ${result.id}: ${result.error}`);
          }
        });
      }

      processed += merchants.length;
      console.log(`Processed ${processed}/${totalMerchants} merchants`);
    }

    return json({
      message: `Successfully processed ${processed}/${totalMerchants} merchants`,
      status: "complete",
    });
  } catch (error: any) {
    // Log any critical errors and disconnect Prisma
    console.error("Migration failed:", error.message);
    return json(
      { error: "Migration failed", details: error.message },
      { status: 500 },
    );
  }
}

async function updateDiscountAutomaticAppMetafields(
  shop: string,
  accessToken: string,
  automaticDiscountAppId: string,
  metafields: any,
) {
  const result = await sendRequest(
    shop,
    accessToken,
    `mutation MetafieldsSet($metafields: [MetafieldsSetInput!]!) {
        metafieldsSet(metafields: $metafields) {
          metafields {
            key
            namespace
            value
            createdAt
            updatedAt
          }
          userErrors {
            field
            message
            code
          }
        }
      }`,
    {
      variables: {
        metafields: [
          {
            key: "function-configuration",
            ownerId: automaticDiscountAppId,
            namespace: "$app:snap-b2b-discount",
            type: "json",
            value: JSON.stringify(metafields),
          },
        ],
      },
    },
  );

  return result;
}

async function getDiscountFunctionId(shop: string, accessToken: string) {
  const result = await sendRequest(
    shop,
    accessToken,
    `{
      shopifyFunctions(first: 250) {
        nodes {
          apiType
          title
          id
        }
      }
    }`,
  );

  return result.data?.shopifyFunctions?.nodes?.find(
    (item: any) => item.title === "discount-function",
  )?.id;
}

async function createDiscountAutomaticApp(
  shop: string,
  accessToken: string,
  functionId: string,
  metafields: any,
) {
  const result = await sendRequest(
    shop,
    accessToken,
    `mutation createAutomaticDiscount(
        $title: String!
        $functionId: String
        $startsAt: DateTime
        $metafields: [MetafieldInput!]
      ) {
        discountAutomaticAppCreate(
          automaticAppDiscount: {
            title: $title
            functionId: $functionId
            discountClasses: [PRODUCT]
            startsAt: $startsAt
            metafields: $metafields
          }
        ) {
          automaticAppDiscount {
            discountId
          }
          userErrors {
            field
            message
          }
        }
      }`,
    {
      title: "SnapB2B Discount Function (DO NOT DELETE)",
      functionId,
      startsAt: new Date().toISOString(),
      metafields: [
        {
          namespace: "$app:snap-b2b-discount",
          key: "function-configuration",
          type: "json",
          value: JSON.stringify(metafields),
        },
      ],
    },
  );

  return result.data?.discountAutomaticAppCreate?.automaticAppDiscount
    ?.discountId as string;
}

/** Debug/single-shop helper: POST with ?shop=my-store.myshopify.com */
export async function action({ request }: ActionFunctionArgs) {
  const shop = new URL(request.url).searchParams.get("shop");
  if (!shop) {
    return json({ error: "Missing required query param: shop" }, { status: 400 });
  }

  const accessToken = await getAccessToken(shop);
  if (!accessToken) {
    return json(
      { error: `No session access token found for shop: ${shop}` },
      { status: 404 },
    );
  }

  const functionId = await getDiscountFunctionId(shop, accessToken);
  return json({ shop, functionId });
}

async function getAccessToken(shop: string) {
  const session = await prisma.session.findFirst({
    where: { shop },
  });

  return session?.accessToken;
}

async function sendRequest(
  shop: string,
  accessToken: string,
  query: string,
  variables?: any,
) {
  const myHeaders = new Headers();
  myHeaders.append("Content-Type", "application/json");
  myHeaders.append("X-Shopify-Access-Token", accessToken);

  const raw = JSON.stringify({
    query,
    variables,
  });

  const requestOptions = {
    method: "POST",
    headers: myHeaders,
    body: raw,
    redirect: "follow" as RequestRedirect,
  };

  try {
    const response = await fetch(
      `https://${shop}/admin/api/2025-04/graphql.json`,
      requestOptions,
    );
    const result = await response.json();
    return result;
  } catch (error) {
    console.error(error);
  }
}
