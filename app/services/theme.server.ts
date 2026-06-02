import type { Session } from "@shopify/shopify-app-remix/server";
import type { admin, Admin } from "~/utils/interface";

export async function checkExistB2bTemplate(
  admin: admin,
  session: Session,
  themeId: number,
) {
  try {
    const allResources = (
      await admin.rest.resources.Asset.all({
        session: session,
        theme_id: themeId,
        fields: "key",
      })
    ).data;
    if (allResources.find((i) => i.key === "templates/page.snap-b2b.liquid"))
      return true;
    else return false;
  } catch (error) {
    return false;
  }
}

export const getThemes = async (admin: admin, session: Session) => {
  return (
    await admin.rest.resources.Theme.all({
      session: session,
    })
  ).data;
};

export async function getMainTheme(admin: admin, session: Session) {
  const themes = await getThemes(admin, session);
  const mainTheme = themes.find((theme) => theme.role === "main");
  return mainTheme;
}

export async function createB2bTemplate(
  admin: admin,
  session: Session,
  themeId: number,
) {
  try {
    const asset = new admin.rest.resources.Asset({ session: session });
    asset.theme_id = themeId;
    asset.key = "templates/page.snap-b2b.liquid";
    asset.value = `<div id="sb2b-page-content">{{ page.content }}</div>`;
    await asset.save({
      update: true,
    });
  } catch (error) {
    return false;
  }
}

export async function upsertB2bTemplate(admin: Admin, session: Session) {
  try {
    const mainTheme = await getMainTheme(admin, session);
    if (!mainTheme || !mainTheme.id) return false;
    // const existB2bTemplate = await checkExistB2bTemplate(
    //   admin,
    //   session,
    //   mainTheme.id,
    // );
    // if (!existB2bTemplate)
    await createB2bTemplate(admin, session, mainTheme.id);
  } catch (error) {
    console.error(error);
  }
}

export async function checkDuplicatePageHandle({
  admin,
  session,
  pageId,
  handle,
}: {
  admin: Admin;
  session: Session;
  pageId?: string;
  handle: string;
}) {
  try {
    const existingPages = (
      await admin.rest.resources.Page.all({
        session: session,
        fields: "handle,id",
      })
    ).data;

    if (
      existingPages?.find(
        (i) => i.handle === handle && i.id !== +(pageId as any),
      )
    )
      return true;
    return false;
  } catch (error) {
    console.error(error);
    return true;
  }
}
