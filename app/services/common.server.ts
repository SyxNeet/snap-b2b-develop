import db from "../services/db.server";

export const deleteDataAfterUninstallApp = async (shop: string) => {
  const excludePrismaInstances = ["merchant", "systemSetting"];

  const prismaInstances = Object.keys(db)
    .filter((key) => typeof db[key]?.deleteMany === "function")
    .filter((key) => !excludePrismaInstances.includes(key));

  try {
    // Delete all data related to the shop
    await Promise.all(
      prismaInstances.map((item: string) => {
        console.log(`Deleting data from ${item}...`);
        return db[item].deleteMany({ where: { shop } });
      }),
    );
  } catch (error) {
    console.error("Delete data error", JSON.stringify(error));
  }

  // Update merchant data
  await db.merchant.updateMany({
    where: { shop },
    data: {
      isInstall: false,
      uninstallAt: new Date(),
      storefrontAccessToken: null,
      klaviyoApiKey: null,
      enableCopyright: true,
      cartTransformId: null,
      automaticDiscountAppId: null,
      subscriptionPlan: "freeV0",
    },
  });
};
