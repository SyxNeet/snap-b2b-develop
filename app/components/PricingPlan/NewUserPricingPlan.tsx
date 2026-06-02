import { useLoaderData, useNavigation, useSubmit } from "@remix-run/react";
import { Layout } from "@shopify/polaris";
import { useState } from "react";
import { ANNUAL_PLAN, MONTHLY_PLAN } from "~/routes/app.app-plan";
import AnnualPlanCard from "./AnnualPlanCard";
import FreePlanCard from "./FreePlanCard";
import InformationLimitCard from "./InformationLimitCard";
import { ModalSwitchFreePlan } from "./ModalSwitchFreePlan";
import MonthlyPlanCard from "./MonthlyPlanCard";
import mixpanel from "mixpanel-browser";

const NewUserPricingPlan = () => {
  const loaderData = useLoaderData<any>();
  const activeSubscription = loaderData.appSubscriptions[0];
  const [isShowConfirmModal, setIsShowConfirmModal] = useState(false);
  const submit = useSubmit();
  const navigation = useNavigation();
  const hasDowngradeYearly = loaderData.merchant?.hasDowngradeYearly || false;
  function handleActivePlan(plan: string, isClaimOffer: boolean) {
    const formData = new FormData();
    formData.append("action", "activate-plan");
    formData.append("plan", plan);
    formData.append("isClaimOffer", isClaimOffer.toString());
    submit(formData, {
      method: "post",
    });
  }

  function handleCancelPlan() {
    const formData = new FormData();
    formData.append("action", "cancel-plan");
    submit(formData, {
      method: "post",
    });
  }

  const handleContactWithUs = () => {
    window.Beacon("open");
    window.Beacon("prefill", {
      subject: "Request for canceling annual plan",
      text: "I want to cancel my annual plan.",
    });
    window.Beacon("navigate", "/ask/message");
  };
  return (
    <Layout>
      {loaderData.hasActivePayment === false && (
        <Layout.Section>
          <InformationLimitCard />
        </Layout.Section>
      )}

      <Layout.Section>
        <div className="@container/PricingCard pt-[8px] ">
          <div className="grid grid-cols-1 @[530px]/PricingCard:grid-cols-2 @[804px]/PricingCard:grid-cols-3 gap-[16px] items-end">
            <FreePlanCard
              appSubscriptions={loaderData?.appSubscriptions?.[0]}
              onActivePlan={() =>
                loaderData?.appSubscriptions?.[0]?.name == "Annual Saver" &&
                !hasDowngradeYearly
                  ? handleContactWithUs()
                  : setIsShowConfirmModal(true)
              }
              active={loaderData.hasActivePayment === false}
              isLoading={
                navigation.state !== "idle" &&
                (navigation.formData?.get("action") === "cancel-plan" ||
                  navigation.formData?.get("isClaimOffer") === "true")
              }
              hasDowngradeYearly={hasDowngradeYearly}
            />
            <MonthlyPlanCard
              onActivePlan={() =>
                loaderData?.appSubscriptions?.[0]?.name == "Annual Saver" &&
                !hasDowngradeYearly
                  ? handleContactWithUs()
                  : handleActivePlan(MONTHLY_PLAN, false)
              }
              appSubscriptions={loaderData?.appSubscriptions?.[0]}
              isLoading={
                navigation.state !== "idle" &&
                navigation.formData?.get("plan") === MONTHLY_PLAN
              }
              active={activeSubscription?.name === MONTHLY_PLAN}
              hasDowngradeYearly={hasDowngradeYearly}
            />

            <AnnualPlanCard
              onActivePlan={() => handleActivePlan(ANNUAL_PLAN, false)}
              active={activeSubscription?.name === ANNUAL_PLAN}
              isLoading={
                navigation.state !== "idle" &&
                navigation.formData?.get("plan") === ANNUAL_PLAN
              }
            />
          </div>
        </div>
      </Layout.Section>

      <ModalSwitchFreePlan
        appSubscriptions={loaderData?.appSubscriptions?.[0]}
        hasDowngradeYearly={hasDowngradeYearly}
        open={isShowConfirmModal}
        onClose={() => {
          setIsShowConfirmModal(false);
        }}
        handleClaimOffer={async () => {
          mixpanel.track("claim_offer", {
            plan: MONTHLY_PLAN,
            isClaimOffer: true,
          });
          handleActivePlan(MONTHLY_PLAN, true);
          setIsShowConfirmModal(false);
        }}
        onSubmit={() => {
          mixpanel.track("cancel_plan");
          handleCancelPlan();
          setIsShowConfirmModal(false);
        }}
      />
    </Layout>
  );
};

export default NewUserPricingPlan;
