import prisma from "./db.server";
export const getAppEmbedStatus = async (
  admin: any,
  session: any,
): Promise<boolean> => {
  try {
    const themes = await admin.rest.resources.Theme.all({
      session: session,
    });
    const activeTheme = themes.data.find((theme: any) => theme.role === "main");
    const settings_data = await admin.rest.resources.Asset.all({
      session: session,
      theme_id: activeTheme?.id,
      asset: { key: "config/settings_data.json" },
    });
    const settings = JSON.parse(settings_data.data[0].value as any);
    return Object.values(settings.current.blocks).some(
      (i: any) =>
        i.type.endsWith("snap-b2b/" + process.env.SHOPIFY_THEME_EXTENSION_ID) &&
        !i.disabled,
    );
  } catch (error) {
    console.error(error);
    return false;
  }
};

export const getStep2Status = async (shop: string) => {
  const [pricing, registration, quickOrderForm] = await Promise.all([
    prisma.settingB2BPricing.findFirst({
      where: { shop },
    }),
    prisma.registrationForm.findFirst({
      where: { shop },
      select: { status: true },
    }),
    prisma.quickOrderForm.findFirst({
      where: { shop },
      select: { status: true },
    }),
  ]);
  return !!pricing || !!registration || !!quickOrderForm;
};

export const getCopyrightStatus = async (shop: string) => {
  try {
    const merchant = await prisma.merchant.findFirst({
      where: { shop },
      select: {
        enableCopyright: true,
      },
    });
    return merchant?.enableCopyright as boolean;
  } catch (error) {
    return true;
  }
};

export const updateDbCopyrightStatus = async (
  shop: string,
  status: boolean,
) => {
  try {
    await prisma.merchant.update({
      where: {
        shop,
      },
      data: {
        enableCopyright: status,
      },
    });
  } catch (error) {}
};
