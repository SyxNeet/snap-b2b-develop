import { InlineStack, Modal, Text } from "@shopify/polaris";
import type { AppSubscription } from "~/interfaces/merchant";

interface Props {
  open: boolean;
  onClose: () => void;
  onSubmit: () => void;
  handleClaimOffer: () => void;
  appSubscriptions: AppSubscription;
  hasDowngradeYearly: boolean;
}

export function ModalSwitchFreePlan(props: Props) {
  return (
    <Modal
      open={props.open}
      onClose={props.onClose}
      title="Are you sure to switch to the Free plan?"
      primaryAction={{
        content: "Downgrade Anyway",
        onAction: props.onSubmit,
      }}
      secondaryActions={[
        {
          content:
            props.appSubscriptions?.name == "Annual Saver" &&
            props.hasDowngradeYearly
              ? "Cancel"
              : "Claim 30% Off Now",
          onAction:
            props.appSubscriptions?.name == "Annual Saver" &&
            props.hasDowngradeYearly
              ? props.onClose
              : props.handleClaimOffer,
        },
      ]}
    >
      <Modal.Section>
        {props.appSubscriptions?.name == "Annual Saver" &&
        props.hasDowngradeYearly ? (
          <Text as="p" variant="bodyMd">
            When you switch to the <b className="font-[550]">Free Plan</b>, all
            active pricing rules and registration forms will be automatically
            disabled
          </Text>
        ) : (
          <InlineStack gap="400" align="start" blockAlign="center">
            <Text as="p" variant="bodyMd">
              You’re switching to the <b className="font-[750]">Free Plan</b> —
              some advanced features will be disabled.
            </Text>
            <Text as="p" variant="bodyMd">
              Stay on your current plan and enjoy{" "}
              <b className="font-[750]">30% off for the next 3 months</b> — keep
              your sales growing without interruption!
            </Text>
          </InlineStack>
        )}
      </Modal.Section>
    </Modal>
  );
}
