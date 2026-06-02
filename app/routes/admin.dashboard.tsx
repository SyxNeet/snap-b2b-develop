import {
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
} from "@remix-run/node";
import { useFetcher } from "@remix-run/react";
import JsonViewerDialog from "~/components/admin/json-viewer-dialog";
import SearchBar from "~/components/admin/search-bar";
import SettingB2BPricing from "~/components/admin/setting-b2b-pricing";
import JsonToTable from "~/components/admin/setting-hide-price";
import SettingQuickOrderForm from "~/components/admin/setting-quick-order-form";
import SettingRegistrationForm from "~/components/admin/setting-registration-form";
import SettingSubscription from "~/components/admin/setting-subscription";
import UserInfo from "~/components/admin/user-informations";
import { AppSidebar } from "~/components/app-sidebar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "~/components/ui/breadcrumb";
import { Separator } from "~/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "~/components/ui/sidebar";
import { authenticateAdmin } from "~/services/admin-auth.server";
import { getB2BPricingSettings } from "~/services/b2b-pricing.server";
import prisma from "~/services/db.server";
import { getActiveSubscriptionsByShop } from "~/services/subscription.server";
import {
  getMerchantByShop,
  updateMerchantHasCustomization,
  updateMerchantHasPricingInstalled,
  updateMerchantReviewStatus,
  updateMerchantEmail,
  updateMerchantHasDowngradeYearly,
} from "~/services/merchant.server";
import { type IMerchant } from "~/utils/interfaces/merchant";
import type { QuickOrderForm } from "~/utils/interfaces/quick-order-form";
import type { Form } from "~/utils/interfaces/registration";
import { type B2BPricing } from "~/utils/interfaces/setting-b2b-pricing";
import { type ISubscription } from "~/utils/interfaces/subscription";

interface RequestBody {
  _action:
    | "search"
    | "updateReviewStatus"
    | "deleteQuickOrderForm"
    | "updateHasCustomization"
    | "updateHasPricingInstalled"
    | "updateEmail"
    | "updateHasDowngradeYearly";
  data: any;
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const user = await authenticateAdmin(request);

  return user;
};

export const action = async ({ request }: ActionFunctionArgs) => {
  try {
    await authenticateAdmin(request);

    const body: RequestBody = await request.json();

    async function getMerchantData(shop: string) {
      const merchant = await getMerchantByShop(body.data.shop);
      const b2bPricingSettings = await getB2BPricingSettings(body.data.shop);
      const listRegistrationForm = await prisma.registrationForm.findMany({
        where: { shop: body.data.shop },
      });
      const settingQuickOrderForm = await prisma.quickOrderForm.findFirst({
        where: { shop: body.data.shop },
      });
      const session = await prisma.session.findFirst({
        where: { shop: body.data.shop },
      });
      const settingHidePrice = await prisma.settingHidePrice.findFirst({
        where: { shop: body.data.shop },
      });
      const subscriptions = await getActiveSubscriptionsByShop(body.data.shop);

      return {
        merchant,
        b2bPricingSettings,
        listRegistrationForm,
        settingQuickOrderForm,
        session,
        settingHidePrice,
        subscriptions,
      };
    }

    switch (body._action) {
      case "search": {
        const merchantData = await getMerchantData(body.data.shop);

        return {
          success: true,
          data: {
            ...merchantData,
          },
        };
      }
      case "updateReviewStatus": {
        const { shop, isReviewed } = body.data;

        const merchant = await updateMerchantReviewStatus(shop, isReviewed);
        const merchantData = await getMerchantData(shop);

        return {
          success: true,
          data: {
            ...merchantData,
            merchant,
          },
        };
      }
      case "deleteQuickOrderForm": {
        const { id } = body.data;
        await prisma.quickOrderForm.delete({
          where: { id },
        });
        return { success: true };
      }
      case "updateHasCustomization": {
        const { shop, hasCustomization } = body.data;
        const merchant = await updateMerchantHasCustomization(
          shop,
          hasCustomization,
        );
        const merchantData = await getMerchantData(shop);

        return {
          success: true,
          data: {
            ...merchantData,
            merchant,
          },
        };
      }
      case "updateHasPricingInstalled": {
        const { shop, hasPricingInstalled } = body.data;
        const merchant = await updateMerchantHasPricingInstalled(
          shop,
          hasPricingInstalled,
        );
        const merchantData = await getMerchantData(shop);

        return {
          success: true,
          data: {
            ...merchantData,
            merchant,
          },
        };
      }
      case "updateHasDowngradeYearly": {
        const { shop, hasDowngradeYearly } = body.data;
        const merchant = await updateMerchantHasDowngradeYearly(
          shop,
          hasDowngradeYearly,
        );
        const merchantData = await getMerchantData(shop);
        return {
          success: true,
          data: {
            ...merchantData,
            merchant,
          },
        };
      }
      case "updateEmail": {
        const { shop, email } = body.data;
        const merchant = await updateMerchantEmail(shop, email);
        const merchantData = await getMerchantData(shop);
        return {
          success: true,
          data: {
            ...merchantData,
            merchant,
          },
        };
      }

      default:
        break;
    }

    return { title: "Admin Dashboard" };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : JSON.stringify(error),
    };
  }
};

export default function AdminDashboard() {
  const fetcher = useFetcher<{
    data: any;
  }>();

  const merchantData: IMerchant | null = fetcher.data?.data?.merchant;
  const b2bPricingSettings: B2BPricing[] | null =
    fetcher.data?.data?.b2bPricingSettings;
  const listRegistrationForm: Form[] | null =
    fetcher.data?.data?.listRegistrationForm;
  const settingQuickOrderForm: QuickOrderForm =
    fetcher.data?.data?.settingQuickOrderForm;
  const session = fetcher.data?.data?.session;
  const settingHidePrice = fetcher.data?.data?.settingHidePrice;
  const subscriptions: ISubscription[] | null =
    fetcher.data?.data?.subscriptions;

  function handleSearchShop(shop: string) {
    fetcher.submit(
      {
        _action: "search",
        data: { shop },
      },
      {
        method: "POST",
        encType: "application/json",
      },
    );
  }

  function handleCheckedChangeIsReviewed(state: boolean): void {
    if (merchantData) {
      fetcher.submit(
        {
          _action: "updateReviewStatus",
          data: { shop: merchantData.shop, isReviewed: state },
        },
        {
          method: "POST",
          encType: "application/json",
        },
      );
    }
  }

  function handleCheckedChangeHasCustomization(state: boolean): void {
    if (merchantData) {
      fetcher.submit(
        {
          _action: "updateHasCustomization",
          data: { shop: merchantData.shop, hasCustomization: state },
        },
        {
          method: "POST",
          encType: "application/json",
        },
      );
    }
  }

  function handleCheckedChangeHasPricingInstalled(state: boolean): void {
    if (merchantData) {
      fetcher.submit(
        {
          _action: "updateHasPricingInstalled",
          data: { shop: merchantData.shop, hasPricingInstalled: state },
        },
        {
          method: "POST",
          encType: "application/json",
        },
      );
    }
  }

  function handleCheckedChangeHasDowngradeYearly(state: boolean): void {
    if (merchantData) {
      fetcher.submit(
        {
          _action: "updateHasDowngradeYearly",
          data: { shop: merchantData.shop, hasDowngradeYearly: state },
        },
        {
          method: "POST",
          encType: "application/json",
        },
      );
    }
  }
  function handleEmailChange(newEmail: string): void {
    if (merchantData) {
      fetcher.submit(
        {
          _action: "updateEmail",
          data: { shop: merchantData.shop, email: newEmail },
        },
        {
          method: "POST",
          encType: "application/json",
        },
      );
    }
  }

  return (
    <SidebarProvider style={{ background: "#313b5be8" }}>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 h-4" />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink href="#">Home</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage>Merchant</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>
        <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
          <JsonViewerDialog>
            <SearchBar onSearch={handleSearchShop} />

            {merchantData && (
              <UserInfo
                session={session}
                cartTransformId={merchantData.cartTransformId}
                country={merchantData.country}
                currency={merchantData.currency}
                email={merchantData.email}
                installAt={merchantData.installAt}
                isInstall={merchantData.isInstall}
                hasCustomization={merchantData.hasCustomization}
                isReviewed={merchantData.isReview}
                hasDowngradeYearly={merchantData.hasDowngradeYearly || false}
                name={merchantData.name}
                reinstallAt={merchantData.reinstallAt}
                shop={merchantData.shop}
                shopifyPlan={merchantData.shopifyPlan}
                storefrontAccessToken={merchantData.storefrontAccessToken}
                subscriptionPlan={merchantData.subscriptionPlan}
                hasPricingInstalled={merchantData.hasPricingInstalled}
                timezone={merchantData.timezone}
                uninstallAt={merchantData.uninstallAt}
                isEnableCopyright={merchantData.enableCopyright}
                onCheckedChangeHasDowngradeYearly={
                  handleCheckedChangeHasDowngradeYearly
                }
                onCheckedChangeIsReviewed={handleCheckedChangeIsReviewed}
                onCheckedChangeHasCustomization={
                  handleCheckedChangeHasCustomization
                }
                onCheckedChangeHasPricingInstalled={
                  handleCheckedChangeHasPricingInstalled
                }
                onEmailChange={handleEmailChange}
              />
            )}

            {subscriptions && subscriptions.length > 0 && (
              <SettingSubscription subscriptions={subscriptions} />
            )}

            {b2bPricingSettings && b2bPricingSettings.length > 0 && (
              <SettingB2BPricing listB2BPricing={b2bPricingSettings} />
            )}

            {listRegistrationForm && listRegistrationForm.length > 0 && (
              <SettingRegistrationForm
                listRegistrationForm={listRegistrationForm}
              />
            )}

            {settingQuickOrderForm && (
              <SettingQuickOrderForm
                settingQuickOrderForm={settingQuickOrderForm}
              />
            )}

            {settingHidePrice && (
              <JsonToTable
                json={settingHidePrice}
                title="Setting Hide Price"
                description="Current hide price configuration"
              />
            )}

            {session && (
              <JsonToTable
                json={session}
                title="Session"
                description="Current session configuration"
              />
            )}
          </JsonViewerDialog>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
