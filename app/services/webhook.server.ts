import Queue from "better-queue";
import {
  getCustomerDetail,
  handleActionAddCustomerNote,
  handleActionAddCustomerTag,
  handleActionAddOrderNote,
  handleActionAddOrderTags,
  handleActionRemoveCustomerTag,
  handleActionRemoveOrderTags,
  isAutoTagRuleMatchCondition,
} from "~/modules/auto-tag/backend/services";
import { ANNUAL_PLAN, MONTHLY_PLAN } from "~/routes/app.app-plan";
import {
  getActiveScheduleB2BPricingSettings,
  optimizeB2BPricingForMetafield,
} from "./b2b-pricing.server";
import { deleteDataAfterUninstallApp } from "./common.server";
import prisma from "./db.server";
import { checkOrderIsB2B, removeOrderAttributes } from "./order.server";
import { getActiveSubscription } from "./pricing-plan.server";
import { updatePageMetafield } from "./registration.server";
import { upsertAppMetafieldsV3 } from "./shopify-metafields.server";
import { assignTagToContact, removeTagByEmail } from "./systeme.server";
import { addOrderTags } from "./shopify-order.server";

type TaskInput = {
  topic: string;
  shop: string;
  session: any;
  admin: any;
  payload: any;
};

const webhookQueue = new Queue(processWebhook, {
  concurrent: 10,
});

async function processWebhook(
  { admin, payload, session, shop, topic }: TaskInput,
  cb: (err: Error | null, result: any) => void,
) {
  try {
    switch (topic) {
      case "APP_UNINSTALLED": {
        await handleAppUninstalled({ admin, session, shop, topic, payload });
        break;
      }
      case "ORDERS_CREATE": {
        await Promise.all([
          handleOrdersCreate({ admin, session, shop, payload, topic }),
          handleOrderCreateForAutoTagRule({
            admin,
            session,
            shop,
            payload,
            topic,
          }),
        ]);

        break;
      }
      case "SHOP_UPDATE": {
        await handleShopUpdate({ admin, session, shop, payload, topic });
        break;
      }
      case "DISCOUNTS_DELETE": {
        await handleDiscountsDelete({ admin, session, shop, payload, topic });
        break;
      }
      case "APP_SUBSCRIPTIONS_UPDATE": {
        await handleAppSubscriptionsUpdate({
          admin,
          session,
          shop,
          payload,
          topic,
        });
        break;
      }
      case "CUSTOMERS_CREATE": {
        await handleCustomersCreateForAutoTagRule({
          admin,
          session,
          shop,
          payload,
          topic,
        });
        break;
      }
      case "ORDERS_PAID": {
        await handleOrdersPaidForAutoTagRule({
          admin,
          session,
          shop,
          payload,
          topic,
        });
        break;
      }
      case "ORDERS_FULFILLED": {
        await handleOrdersFulfilledForAutoTagRule({
          admin,
          session,
          shop,
          payload,
          topic,
        });
        break;
      }
      case "ORDERS_CANCELLED": {
        await handleOrdersCancelledForAutoTagRule({
          admin,
          session,
          shop,
          payload,
          topic,
        });
        break;
      }

      case "CUSTOMERS_DATA_REQUEST":
      case "CUSTOMERS_REDACT":
      case "SHOP_REDACT":
      default:
        break;
    }

    cb(null, {
      topic,
      shop,
    });
  } catch (error) {
    cb(
      error as Error,
      error instanceof Error ? error.message : "Unknown error",
    );
  }
}

async function handleActionForAutoTagRule(
  autoTagRule: any,
  payload: any,
  actionType: string,
) {
  console.log("🚀 ~ payload:", payload);
  console.log("🚀 ~ actionType:", actionType);
  const actions = autoTagRule.actions;

  if (actions.length > 0) {
    for (const action of actions) {
      if (action.actionType === "add_customer_tag") {
        let customerId = "";
        if (actionType === "CUSTOMERS_CREATE") {
          customerId = payload?.id;
        } else if (
          actionType === "ORDERS_CREATE" ||
          actionType === "ORDERS_PAID" ||
          actionType === "ORDERS_FULFILLED" ||
          actionType === "ORDERS_CANCELLED"
        ) {
          customerId = payload?.customer?.id;
        }

        console.log("🚀 ~ customerId:", customerId);
        await handleActionAddCustomerTag(action, autoTagRule.shop, customerId);
      }

      if (action.actionType === "remove_customer_tag") {
        let customerId = "";
        if (actionType === "CUSTOMERS_CREATE") {
          customerId = payload.id;
        } else {
          customerId = payload.customer?.id;
        }

        await handleActionRemoveCustomerTag(
          action,
          autoTagRule.shop,
          customerId,
        );
      }

      if (action.actionType === "add_customer_note") {
        let customerId = "";
        if (actionType === "CUSTOMERS_CREATE") {
          customerId = payload.id;
        } else {
          customerId = payload.customer?.id;
        }

        await handleActionAddCustomerNote(action, autoTagRule.shop, customerId);
      }

      if (action.actionType === "add_order_note") {
        let orderId = payload.id;

        await handleActionAddOrderNote(action, autoTagRule.shop, orderId);
      }

      if (action.actionType === "add_order_tag") {
        let orderId = payload.id;

        await handleActionAddOrderTags(action, autoTagRule.shop, orderId);
      }

      if (action.actionType === "remove_order_tag") {
        let orderId = payload.id;

        await handleActionRemoveOrderTags(action, autoTagRule.shop, orderId);
      }
    }
  }
}

export async function handleOrdersCancelledForAutoTagRule(params: TaskInput) {
  const autoTagRules = await prisma.autoTagRule.findMany({
    where: {
      shop: params.shop,
      status: "ACTIVE",
      eventStart: "order_canceled",
    },
    orderBy: {
      priority: "asc",
    },
  });

  if (autoTagRules.length > 0) {
    const customerId = params.payload.customer?.id;
    const customerDetail = await getCustomerDetail(
      customerId,
      params.admin?.graphql,
    );
    // check condition match
    const autoTagRuleMatchCondition = autoTagRules.find((item) =>
      isAutoTagRuleMatchCondition(item as any, {
        ...params.payload,
        customerTags: customerDetail?.customer?.tags,
      }),
    );

    console.log(
      "🚀 ~ handleOrdersCancelledForAutoTagRule ~ autoTagRuleMatchCondition:",
      autoTagRuleMatchCondition,
    );
    if (autoTagRuleMatchCondition) {
      await handleActionForAutoTagRule(
        autoTagRuleMatchCondition,
        params.payload,
        "ORDERS_CANCELLED",
      );
    }
  }
}

export async function handleOrdersFulfilledForAutoTagRule(params: TaskInput) {
  const autoTagRules = await prisma.autoTagRule.findMany({
    where: {
      shop: params.shop,
      status: "ACTIVE",
      eventStart: "order_fulfilled",
    },
    orderBy: {
      priority: "asc",
    },
  });

  if (autoTagRules.length > 0) {
    const customerId = params.payload.customer?.id;
    const customerDetail = await getCustomerDetail(
      customerId,
      params.admin?.graphql,
    );
    // check condition match
    const autoTagRuleMatchCondition = autoTagRules.find((item) =>
      isAutoTagRuleMatchCondition(item as any, {
        ...params.payload,
        customerTags: customerDetail?.customer?.tags,
      }),
    );

    if (autoTagRuleMatchCondition) {
      await handleActionForAutoTagRule(
        autoTagRuleMatchCondition,
        params.payload,
        "ORDERS_FULFILLED",
      );
    }
  }
}

export async function handleOrdersPaidForAutoTagRule(params: TaskInput) {
  const autoTagRules = await prisma.autoTagRule.findMany({
    where: {
      shop: params.shop,
      status: "ACTIVE",
      eventStart: "order_paid",
    },
    orderBy: {
      priority: "asc",
    },
  });

  if (autoTagRules.length > 0) {
    const customerId = params.payload.customer?.id;
    const customerDetail = await getCustomerDetail(
      customerId,
      params.admin?.graphql,
    );
    // check condition match
    const autoTagRuleMatchCondition = autoTagRules.find((item) =>
      isAutoTagRuleMatchCondition(item as any, {
        ...params.payload,
        customerTags: customerDetail?.customer?.tags,
      }),
    );

    if (autoTagRuleMatchCondition) {
      await handleActionForAutoTagRule(
        autoTagRuleMatchCondition,
        params.payload,
        "ORDERS_PAID",
      );
    }
  }
}

export async function handleOrderCreateForAutoTagRule(params: TaskInput) {
  const autoTagRules = await prisma.autoTagRule.findMany({
    where: {
      shop: params.shop,
      status: "ACTIVE",
      eventStart: "order_created",
    },
    orderBy: {
      priority: "asc",
    },
  });

  if (autoTagRules.length > 0) {
    const customerId = params.payload.customer?.id;
    const customerDetail = await getCustomerDetail(
      customerId,
      params.admin?.graphql,
    );
    // check condition match
    const autoTagRuleMatchCondition = autoTagRules.find((item) =>
      isAutoTagRuleMatchCondition(item as any, {
        ...params.payload,
        customerTags: customerDetail?.customer?.tags,
      }),
    );
    console.log(
      "🚀 ~ handleOrderCreateForAutoTagRule ~ autoTagRuleMatchCondition:",
      autoTagRuleMatchCondition,
    );

    if (autoTagRuleMatchCondition) {
      await handleActionForAutoTagRule(
        autoTagRuleMatchCondition,
        params.payload,
        "ORDERS_CREATE",
      );
    }
  }
}

export async function handleCustomersCreateForAutoTagRule(params: TaskInput) {
  console.log("Customer create for auto tag rule");
  const autoTagRules = await prisma.autoTagRule.findMany({
    where: {
      shop: params.shop,
      status: "ACTIVE",
      eventStart: "customer_created",
    },
    orderBy: {
      priority: "asc",
    },
  });

  if (autoTagRules.length > 0) {
    const customerDetail = await getCustomerDetail(
      params.payload.id,
      params.admin?.graphql,
    );

    // check condition match
    const autoTagRuleMatchCondition = autoTagRules.find((item) =>
      isAutoTagRuleMatchCondition(item as any, {
        ...params.payload,
        customerTags: customerDetail?.customer?.tags,
      }),
    );
    console.log(
      "🚀 ~ Customer create auto tag rule match condition:",
      autoTagRuleMatchCondition,
    );

    if (autoTagRuleMatchCondition) {
      await handleActionForAutoTagRule(
        autoTagRuleMatchCondition,
        params.payload,
        "CUSTOMERS_CREATE",
      );
    }
  }
}

async function handleAppSubscriptionsUpdate({
  admin,
  session,
  shop,
  payload,
  topic,
}: TaskInput) {
  const {
    name: subscriptionName,
    status: subscriptionStatus,
    admin_graphql_api_id,
  } = payload.app_subscription;
  const isNewUser =
    subscriptionName === MONTHLY_PLAN || subscriptionName === ANNUAL_PLAN;
  if (subscriptionStatus === "ACTIVE") {
    await handleActiveSubscription({
      admin,
      shop,
      isNewUser,
      subscriptionName,
    });
  } else {
    await handleInactiveSubscription({
      admin,
      shop,
      isNewUser,
      admin_graphql_api_id,
      subscriptionStatus,
    });
  }
}

async function handleActiveSubscription({
  admin,
  shop,
  isNewUser,
  subscriptionName,
}: {
  admin: any;
  shop: string;
  isNewUser: boolean;
  subscriptionName: string;
}) {
  const subscriptionPlan = isNewUser ? "subscriptionV0" : "subscription";
  const merchant = await prisma.merchant.findFirst({
    where: { shop },
  });
  const isClaimOffer =
    merchant?.trackingClaimOffer && subscriptionName === MONTHLY_PLAN;
  await Promise.all([
    prisma.merchant.update({
      where: { shop },
      data: {
        subscriptionPlan,
        hasDowngradeYearly: false,
        hasClaimOffer: isClaimOffer,
      },
    }),
    reactivateB2BPricingSettings(shop),
    reactivateRegistrationForms(shop),
  ]);

  const [b2bPriceSettings, registrationForms] = await Promise.all([
    getActiveScheduleB2BPricingSettings(shop),
    prisma.registrationForm.findMany({
      where: { shop },
    }),
  ]);

  // Optimize B2B pricing data for metafield storage
  const optimizedB2BSettings = optimizeB2BPricingForMetafield(b2bPriceSettings);

  await upsertAppMetafieldsV3({
    graphql: admin.graphql,
    metafields: [
      {
        namespace: "setting",
        key: "setting-b2b-pricing",
        value: JSON.stringify(optimizedB2BSettings),
        type: "json",
      },
      {
        namespace: "setting",
        key: "registration-forms",
        value: JSON.stringify(registrationForms),
        type: "json",
      },
    ],
  });

  for (const form of registrationForms) {
    await updatePageMetafield(admin, "gid://shopify/Page/" + form.pageId, {
      type: "registration",
      form,
    });
  }

  const activeSubscription = await getActiveSubscription(admin.graphql);

  if (
    activeSubscription.currentAppInstallation.activeSubscriptions.length === 0
  ) {
    return;
  }

  await Promise.all([
    prisma.subscription.create({
      data: {
        id: activeSubscription.currentAppInstallation.activeSubscriptions[0].id,
        name: activeSubscription.currentAppInstallation.activeSubscriptions[0]
          .name,
        status:
          activeSubscription.currentAppInstallation.activeSubscriptions[0]
            .status,
        test: activeSubscription.currentAppInstallation.activeSubscriptions[0]
          .test,
        trialDays:
          activeSubscription.currentAppInstallation.activeSubscriptions[0]
            .trialDays,
        currentPeriodEnd:
          activeSubscription.currentAppInstallation.activeSubscriptions[0]
            .currentPeriodEnd,
        shop,
      },
    }),
    prisma.merchant.update({
      where: { shop },
      data: { hasUpgradeToPaidPlan: true },
    }),
  ]);
}

async function handleInactiveSubscription({
  admin,
  shop,
  isNewUser,
  admin_graphql_api_id,
  subscriptionStatus,
}: {
  admin: any;
  shop: string;
  isNewUser: boolean;
  admin_graphql_api_id: string;
  subscriptionStatus: string;
}) {
  const activeSubscription = await getActiveSubscription(admin.graphql);
  console.log(
    "🚀 ~ handleInactiveSubscription ~ activeSubscription:",
    activeSubscription,
  );

  if (
    activeSubscription.currentAppInstallation.activeSubscriptions.length > 0
  ) {
    return;
  }

  const subscriptionPlan = isNewUser ? "freeV0" : "free";

  await Promise.all([
    prisma.subscription.update({
      where: { id: admin_graphql_api_id },
      data: { status: subscriptionStatus },
    }),
    prisma.merchant.update({
      where: { shop },
      data: { subscriptionPlan, hasDowngradeYearly: false },
    }),
    deactivateB2BPricingSettings(shop),
    deactivateRegistrationForms(shop),
  ]);

  const [b2bPriceSettings, registrationForms] = await Promise.all([
    getActiveScheduleB2BPricingSettings(shop),
    prisma.registrationForm.findMany({
      where: { shop },
    }),
  ]);

  // Optimize B2B pricing data for metafield storage
  const optimizedB2BSettings = optimizeB2BPricingForMetafield(b2bPriceSettings);

  await upsertAppMetafieldsV3({
    graphql: admin.graphql,
    metafields: [
      {
        namespace: "setting",
        key: "setting-b2b-pricing",
        value: JSON.stringify(optimizedB2BSettings),
        type: "json",
      },
      {
        namespace: "setting",
        key: "registration-forms",
        value: JSON.stringify(registrationForms),
        type: "json",
      },
    ],
  });

  for (const form of registrationForms) {
    await updatePageMetafield(admin, "gid://shopify/Page/" + form.pageId, {
      type: "registration",
      form,
    });
  }
}

async function handleDiscountsDelete({
  admin,
  session,
  shop,
  payload,
  topic,
}: TaskInput) {
  const merchantDiscountId = await prisma.merchant.findFirst({
    where: { shop, automaticDiscountAppId: payload.admin_graphql_api_id },
    select: { email: true },
  });

  if (!merchantDiscountId) {
    return;
  }

  await prisma.merchant.update({
    where: { shop },
    data: {
      automaticDiscountAppId: null,
    },
  });
}

async function handleAppUninstalled({ admin, session, shop }: TaskInput) {
  const merchant = await prisma.merchant.findFirst({
    where: { shop },
    select: { email: true },
  });

  if (merchant) {
    removeTagByEmail(merchant.email, 1163360);
  }

  if (admin && session) {
    try {
      const pageIds = [
        ...(await prisma.registrationForm.findMany({
          where: { shop },
          select: { pageId: true },
        })),
        ...(await prisma.quickOrderForm.findMany({
          where: { shop },
          select: { pageId: true },
        })),
      ].map((page) => page.pageId);

      await Promise.all(
        pageIds.map(async (id) => {
          if (id) {
            try {
              await admin.rest.resources.Page.delete({
                session,
                id: +id,
              });
            } catch (error) {
              console.error(`Error deleting page with id ${id}`, error);
            }
          }
        }),
      );
    } catch (error) {
      console.error("Error deleting pages", error);
    }
  }

  if (session) {
    await deleteDataAfterUninstallApp(shop);
  }
}

async function handleOrdersCreate({
  shop,
  payload,
  admin,
  session,
}: TaskInput) {
  const isB2B = await checkOrderIsB2B(payload, shop);
  const snapB2bAttribute = payload.note_attributes?.find(
    (item: any) => item?.name === "snap_b2b_data",
  );

  if (snapB2bAttribute?.value && payload.admin_graphql_api_id) {
    try {
      const snapData = JSON.parse(snapB2bAttribute.value);
      const taxExemption = snapData?.taxExemption;

      if (taxExemption?.valid === true) {
        const rawTags = Array.isArray((taxExemption as any).autoAddTags)
          ? (taxExemption as any).autoAddTags
          : [];
        const orderTags = rawTags
          .map((t: any) => String(t).trim())
          .filter(Boolean);

        if (orderTags.length > 0) {
          await addOrderTags(shop, payload.admin_graphql_api_id, orderTags);
        }
      }
    } catch (error) {
      console.error(
        "[Webhook][ORDERS_CREATE] Failed to apply tax exempt order tag",
        error,
      );
    }
  }
  // Remove note attribute: snap_b2b_data from order
  await removeOrderAttributes(
    admin.graphql,
    payload.admin_graphql_api_id,
    payload.note_attributes,
  );

  const shippingRuleId = payload.note_attributes?.find(
    (item: any) => item.name === "snapb2b_shipping_rule_id",
  )?.value;

  if (shippingRuleId) {
    await prisma.shippingRule.update({
      where: { id: +shippingRuleId },
      data: {
        totalUsageCount: {
          increment: 1,
        },
      },
    });
    await prisma.shippingRuleCustomerUsage.upsert({
      where: {
        shop_shippingRuleId_customerId: {
          shop: session.shop,
          customerId: payload.customer?.id + "",
          shippingRuleId: +shippingRuleId,
        },
      },
      create: {
        shop: session.shop,
        shippingRuleId: +shippingRuleId,
        customerId: payload.customer?.id + "",
        usageCount: 1,
      },
      update: {
        usageCount: {
          increment: 1,
        },
      },
    });
  }

  if (isB2B) {
    await prisma.b2BOrder.create({
      data: {
        shop,
        order_id: payload.id + "",
        revenue: +payload.total_price,
        currency: payload.currency,
      },
    });

    const totalB2BOrder = await prisma.b2BOrder.count({
      where: {
        shop,
      },
    });

    if (totalB2BOrder === 1) {
      const merchantEmail = await prisma.merchant.findFirst({
        where: { shop },
        select: { email: true },
      });

      if (!merchantEmail) {
        throw new Error("Merchant email not found");
      }

      await assignTagToContact(merchantEmail.email, 1163361);
    } else if (totalB2BOrder === 10) {
      const merchantEmail = await prisma.merchant.findFirst({
        where: { shop },
        select: { email: true },
      });

      if (!merchantEmail) {
        throw new Error("Merchant email not found");
      }

      await assignTagToContact(merchantEmail.email, 1163363);
    }
  }
}

async function handleShopUpdate({ shop, payload }: TaskInput) {
  try {
    const merchant = await prisma.merchant.findFirst({
      where: { shop },
      select: { email: true },
    });
    if (!merchant) {
      console.error(
        `[Webhook][SHOP_UPDATE] Merchant not found for shop: ${shop}`,
      );
      return;
    }

    await prisma.merchant.update({
      where: { shop },
      data: {
        email: payload.email,
        country: payload.country,
        currency: payload.currency,
        timezone: payload.timezone,
      },
    });
  } catch (err) {
    console.error(
      `[Webhook][SHOP_UPDATE] Error updating merchant email for shop: ${shop}`,
      err,
    );
  }
}

async function deactivateB2BPricingSettings(shop: string) {
  try {
    const currentDate = new Date();

    // Get all active B2B pricing settings that have startDate and endDate in the future
    const activeSettings = await prisma.settingB2BPricing.findMany({
      where: {
        shop,
        OR: [
          { startDate: { gt: currentDate } },
          { endDate: { gt: currentDate } },
          { startDate: null },
          { endDate: null },
        ],
      },
    });

    // Update each setting to save current dates and set new dates to current date
    for (const setting of activeSettings) {
      await prisma.settingB2BPricing.update({
        where: { id: setting.id },
        data: {
          lastStartDate: setting.startDate,
          lastEndDate: setting.endDate,
          startDate: currentDate,
          endDate: currentDate,
        },
      });
    }

    console.log(
      `[Webhook] Deactivated ${activeSettings.length} B2B pricing settings for shop: ${shop}`,
    );
  } catch (error) {
    console.error(
      `[Webhook] Error deactivating B2B pricing settings for shop: ${shop}`,
      error,
    );
  }
}

async function reactivateB2BPricingSettings(shop: string) {
  try {
    // Get all B2B pricing settings that have been deactivated (have lastStartDate or lastEndDate)
    const deactivatedSettings = await prisma.settingB2BPricing.findMany({
      where: {
        shop,
        OR: [{ lastStartDate: { not: null } }, { lastEndDate: { not: null } }],
      },
    });

    // Restore each setting's original dates and reactivate
    for (const setting of deactivatedSettings) {
      await prisma.settingB2BPricing.update({
        where: { id: setting.id },
        data: {
          startDate: setting.lastStartDate,
          endDate: setting.lastEndDate,
          lastStartDate: null,
          lastEndDate: null,
        },
      });
    }

    console.log(
      `[Webhook] Reactivated ${deactivatedSettings.length} B2B pricing settings for shop: ${shop}`,
    );
  } catch (error) {
    console.error(
      `[Webhook] Error reactivating B2B pricing settings for shop: ${shop}`,
      error,
    );
  }
}

async function deactivateRegistrationForms(shop: string) {
  try {
    // Get all active registration forms
    const activeForms = await prisma.registrationForm.findMany({
      where: {
        shop,
        status: true,
      },
    });

    // Update each form to save current status and deactivate
    for (const form of activeForms) {
      await prisma.registrationForm.update({
        where: { id: form.id },
        data: {
          lastStatus: form.status,
          status: false,
        },
      });
    }

    console.log(
      `[Webhook] Deactivated ${activeForms.length} registration forms for shop: ${shop}`,
    );
  } catch (error) {
    console.error(
      `[Webhook] Error deactivating registration forms for shop: ${shop}`,
      error,
    );
  }
}

async function reactivateRegistrationForms(shop: string) {
  try {
    // Get all registration forms that have been deactivated (have lastStatus)
    const deactivatedForms = await prisma.registrationForm.findMany({
      where: {
        shop,
        lastStatus: { not: null },
      },
    });

    // Restore each form's original status and clear lastStatus
    for (const form of deactivatedForms) {
      await prisma.registrationForm.update({
        where: { id: form.id },
        data: {
          status: form.lastStatus || true,
          lastStatus: null,
        },
      });
    }

    console.log(
      `[Webhook] Reactivated ${deactivatedForms.length} registration forms for shop: ${shop}`,
    );
  } catch (error) {
    console.error(
      `[Webhook] Error reactivating registration forms for shop: ${shop}`,
      error,
    );
  }
}

webhookQueue.on("task_finish", (taskId, result) => {
  console.log(`[Webhook] ${result.topic} - ${result.shop} success`);
});

webhookQueue.on("task_failed", function (taskId, errorMessage) {
  console.error(`[Webhook] failed: ${errorMessage}`);
});

export default webhookQueue;
