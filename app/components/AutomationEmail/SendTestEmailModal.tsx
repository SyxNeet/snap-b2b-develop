import { useFetcher } from "@remix-run/react";
import { Box, Modal, TextField } from "@shopify/polaris";
import { useField } from "@shopify/react-form";
import { useEffect } from "react";
import type { B2bEmail } from "~/utils/interfaces/automation-email";

const SendTestEmailModal = ({
  emailTemplate,
  onClose,
}: {
  emailTemplate?: B2bEmail;
  onClose: any;
}) => {
  const fetcher = useFetcher();
  const email = useField<string>({
    value: "",
    validates: (value) => {
      if (
        !value.match(
          /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$/,
        )
      )
        return "Invalid email";
    },
  });

  useEffect(() => {
    if (fetcher.data && fetcher.state === "idle") {
      onClose();
      shopify.toast.show("Email sent");
    }
    // eslint-disable-next-line
  }, [fetcher.data, fetcher.state]);

  const isSending = fetcher.state !== "idle";
  return (
    <Modal
      size="small"
      open={true}
      title="Send test email to"
      onClose={onClose}
      primaryAction={{
        content: isSending ? "Sending..." : "Send",
        onAction: () => {
          const errors = email.runValidation();
          if (errors && errors.length > 0) return;
          fetcher.submit(
            {
              emailTemplate,
              to: email.value,
            } as any,
            {
              method: "POST",
              encType: "application/json",
              action: "/api/admin/test-email",
            },
          );
        },
        disabled: isSending,
      }}
      secondaryActions={[
        {
          content: "Cancel",
          onAction: onClose,
          disabled: isSending,
        },
      ]}
    >
      <Box padding="400">
        <TextField
          label="Email"
          type="email"
          value={email.value}
          onChange={email.onChange}
          autoComplete="email"
          error={email.error}
        />
      </Box>
    </Modal>
  );
};

export default SendTestEmailModal;
