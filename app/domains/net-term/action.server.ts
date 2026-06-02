import { type NetTermStatus } from "@prisma/client";
import { type ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "~/services/shopify.server";
import {
  checkDuplicateName,
  checkDuplicatePriority,
  createNetTerm,
  increaseNetTermSettingCount,
  updateNetTerm,
  updateNetTermStatus,
} from "./service.server";
import { type NetTermInput } from "./types";
import { upsertTranslationData, upsertB2BMetafieldTranslate, deleteTranslationData, deleteB2BMetafieldTranslate } from "~/services/b2b-translation.server";
import prisma from "~/services/db.server";

export async function action({ request }: ActionFunctionArgs) {
  const { session, admin } = await authenticate.admin(request);

  // Handle translation save (similar to registration form)
  const contentType = request.headers.get("content-type");
  if (contentType && contentType.includes("application/json")) {
    const { data, translations, id } = await request.json();

    // Handle form save with translations
    let netTerm;
    let isNew = false;

    if (id === "new") {
      isNew = true;
      const isDuplicate = await checkDuplicateName(data.name, session.shop);
      if (isDuplicate) {
        return {
          success: false,
          message: "Net term name already exists",
        };
      }

      const isDuplicatePriority = await checkDuplicatePriority(
        data.priority,
        session.shop,
      );

      if (isDuplicatePriority) {
        return {
          success: false,
          message: "Net term priority already exists",
        };
      }

      netTerm = await createNetTerm(data, session.shop);
      await increaseNetTermSettingCount(session.shop);
    } else {
      const netTermId = +(id as any);

      const isDuplicate = await checkDuplicateName(data.name, session.shop, netTermId);
      if (isDuplicate) {
        return {
          success: false,
          message: "Net term name already exists",
        };
      }

      const isDuplicatePriority = await checkDuplicatePriority(
        data.priority,
        session.shop,
        netTermId,
      );

      if (isDuplicatePriority) {
        return {
          success: false,
          message: "Net term priority already exists",
        };
      }

      netTerm = await updateNetTerm(data, netTermId, session.shop);
    }

    // Handle translations if provided (for both new and existing net terms)
    let translationError: Error | null = null;
    if (translations) {
      try {
        const parsedTranslations = JSON.parse(translations);
        if (parsedTranslations && typeof parsedTranslations === "object") {
          // Use the actual net term id (id has been updated for new net terms)
          const netTermId = isNew ? netTerm.id : +(id as any);

          // Check if user wants to remove all translations (empty language array)
          if (Array.isArray(parsedTranslations.language) && parsedTranslations.language.length === 0) {

            // Delete translation data from database
            await deleteTranslationData(
              session.shop,
              String(netTermId),
              "net_term",
            );

            // Delete metafield translations
            await deleteB2BMetafieldTranslate(
              admin.graphql,
              String(netTermId),
              "net_term",
            );

          } else {
            // Save or update translations normally
            const dataTranslate = await upsertTranslationData(
              parsedTranslations,
              session.shop,
              String(netTermId),
              "net_term",
            );

            await upsertB2BMetafieldTranslate(
              admin.graphql,
              String(netTermId),
              "net_term",
              JSON.stringify(dataTranslate),
            );

            // Update the list of net term IDs
            await updateNetTermIdsMetafield(session.shop, admin.graphql);

          }
        }
      } catch (error) {
        translationError = error instanceof Error ? error : new Error("Translation save failed");
        console.error("Failed to save net term translations:", translationError);
        // Don't fail the entire operation if translations fail
        // But we could return a warning if needed
      }
    } else {
      console.log("No net term translations to save");
    }

    // Return success with any translation errors if they occurred
    const result: any = {
      success: true,
      data: netTerm,
      message: isNew ? "Created" : "Updated"
    };
    if (translations && translationError) {
      result.translationError = translationError.message;
    }

    return result;
  }

  // Handle legacy form data requests (for status updates)
  const formData = await request.formData();
  const action = formData.get("action");

  if (action === "create") {
    const data = JSON.parse(formData.get("data") as string) as NetTermInput;

    const isDuplicate = await checkDuplicateName(data.name, session.shop);
    if (isDuplicate) {
      return {
        success: false,
        message: "Net term name already exists",
      };
    }

    const isDuplicatePriority = await checkDuplicatePriority(
      data.priority,
      session.shop,
    );

    if (isDuplicatePriority) {
      return {
        success: false,
        message: "Net term priority already exists",
      };
    }

    const netTerm = await createNetTerm(data, session.shop);
    await increaseNetTermSettingCount(session.shop);

    return {
      success: true,
      data: netTerm,
      message: "Created",
    };
  } else if (action === "update") {
    const data = JSON.parse(formData.get("data") as string) as NetTermInput;
    const id = formData.get("id") as string;

    const isDuplicate = await checkDuplicateName(data.name, session.shop, +id);

    if (isDuplicate) {
      return {
        success: false,
        message: "Net term name already exists",
      };
    }

    const isDuplicatePriority = await checkDuplicatePriority(
      data.priority,
      session.shop,
      +id,
    );

    if (isDuplicatePriority) {
      return {
        success: false,
        message: "Net term priority already exists",
      };
    }

    const netTerm = await updateNetTerm(data, +id, session.shop);

    return {
      success: true,
      data: netTerm,
      message: "Updated",
    };
  } else if (action === "update-status") {
    const id = formData.get("id") as string;
    const status = formData.get("status") as string;

    const netTerm = await updateNetTermStatus(
      +id,
      session.shop,
      status as NetTermStatus,
    );

    return {
      success: true,
      data: netTerm,
      message: "Status updated",
    };
  }

  return null;
}


export async function updateNetTermIdsMetafield(
  shop: string,
  graphql: any,
) {
  try {
    const netTermIds = await getNetTermIds(shop);

    // Get shop ID instead of app installation ID
    const shopResponse = await graphql(`
      #graphql
      query {
        shop {
          id
        }
      }
    `);

    const data = await shopResponse.json();
    const shopId = data.data?.shop?.id;

    if (!shopId) {
      throw new Error("Could not get shop ID");
    }

    const response = await graphql(
      `
        #graphql
        mutation MetafieldsSet($metafields: [MetafieldsSetInput!]!) {
          metafieldsSet(metafields: $metafields) {
            metafields {
              id
              key
              namespace
              value
            }
            userErrors {
              field
              message
              code
            }
          }
        }
      `,
      {
        variables: {
          metafields: [
            {
              namespace: "b2b_setting",
              key: "net_term_ids",
              type: "json",
              value: JSON.stringify(netTermIds),
              ownerId: shopId,
            },
          ],
        },
      },
    );

    const res = await response.json();

    if (res.data?.metafieldsSet?.userErrors?.length > 0) {
      console.error(
        "Metafield errors:",
        response.data.metafieldsSet.userErrors,
      );
      throw new Error(
        "Failed to update net term IDs metafield: " +
          res.data.metafieldsSet.userErrors[0].message,
      );
    }

    return res.data?.metafieldsSet?.metafields?.[0];
  } catch (error) {
    console.error("Error updating net term IDs metafield:", error);
    throw error;
  }
}

export async function getNetTermIds(shop: string) {
  try {
    const netTerms = await prisma.netTerm.findMany({
      where: { shop },
      select: { id: true },
      orderBy: { priority: "asc" },
    });

    return netTerms.map((netTerm) => netTerm.id.toString());
  } catch (error) {
    console.error("Error getting net term IDs:", error);
    return [];
  }
}
