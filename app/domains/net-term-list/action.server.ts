import { type ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "~/services/shopify.server";
import { deleteNetTerm } from "../net-term/service.server";
import {
  bulkActivateNetTerms,
  bulkDeactivateNetTerms,
  bulkDeleteNetTerms,
} from "./service.server";
import { deleteTranslationData, deleteB2BMetafieldTranslate } from "~/services/b2b-translation.server";
import { updateNetTermIdsMetafield } from "../net-term/action.server";

export async function action({ request }: ActionFunctionArgs) {
  const { session, admin } = await authenticate.admin(request);
  const formData = await request.formData();
  const action = formData.get("action");

  if (action === "delete") {
    const id = formData.get("id") as string;

    await deleteNetTerm(+id, session.shop);

    // Cascade delete translations and metafield for this net term
    await deleteTranslationData(session.shop, String(id), "net_term");
    await deleteB2BMetafieldTranslate(admin.graphql, String(id), "net_term");

    // Refresh net term IDs metafield
    await updateNetTermIdsMetafield(session.shop, admin.graphql);

    return {
      success: true,
      message: "Deleted",
    };
  } else if (action === "bulk-activate") {
    const ids = formData.get("ids") as string;
    const idArray = ids.split(",");
    await bulkActivateNetTerms(idArray, session.shop);

    return {
      success: true,
      message: "Bulk activated",
    };
  } else if (action === "bulk-deactivate") {
    const ids = formData.get("ids") as string;
    const idArray = ids.split(",");
    await bulkDeactivateNetTerms(idArray, session.shop);

    return {
      success: true,
      message: "Bulk deactivated",
    };
  } else if (action === "bulk-delete") {
    const ids = formData.get("ids") as string;
    const idArray = ids.split(",");
    await bulkDeleteNetTerms(idArray, session.shop);

    // Cascade delete translations and metafields for all ids
    await Promise.all(
      idArray.map((netTermId) =>
        deleteTranslationData(session.shop, String(netTermId), "net_term")
      )
    );
    await Promise.all(
      idArray.map((netTermId) =>
        deleteB2BMetafieldTranslate(admin.graphql, String(netTermId), "net_term")
      )
    );

    // Refresh net term IDs metafield
    await updateNetTermIdsMetafield(session.shop, admin.graphql);

    return {
      success: true,
      message: "Bulk deleted",
    };
  }

  return null;
}
