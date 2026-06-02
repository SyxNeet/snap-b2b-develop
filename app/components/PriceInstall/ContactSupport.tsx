import { useFetcher } from "@remix-run/react";
import {
  BlockStack,
  Box,
  Button,
  InlineGrid,
  Select,
  Spinner,
  Text,
  TextField,
} from "@shopify/polaris";
import { notEmpty, useField, validateAll } from "@shopify/react-form";
import { useEffect } from "react";

export const ContactSupport = () => {
  const fetcher = useFetcher<any>({
    key: "contact-support-get-themes",
  });
  const submitFetcher = useFetcher();
  const submitSuccess = useField(false);

  const email = useField({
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
  const theme = useField<any>({
    value: "",
    validates: [notEmpty("Please select a theme")],
  });

  const collaboratorCode = useField("");
  useEffect(() => {
    fetcher.submit(
      { action: "getThemes" },
      {
        action: "/api/admin/price-install",
        method: "GET",
      },
    );
  }, []); // eslint-disable-line

  useEffect(() => {
    if (fetcher.data?.merchantEmail) {
      email.onChange(fetcher.data.merchantEmail);
    }
  }, [fetcher.data?.merchantEmail]); // eslint-disable-line

  const allThemes = ((fetcher.data as any)?.themes || [])?.map((i: any) => ({
    ...i,
    id: i.id.toString(),
  }));

  const handleSubmit = () => {
    const errors = validateAll({ email, theme });
    if (errors && errors.length > 0) return;
    const selectedTheme = allThemes?.find((i: any) => i.id === theme.value);
    if (!selectedTheme) return;
    submitFetcher.submit(
      {
        action: "contactSupport",
        data: {
          email: email.value,
          theme: selectedTheme,
          collaboratorCode: collaboratorCode.value?.trim(),
        },
      },
      {
        action: "/api/admin/price-install",
        method: "POST",
        encType: "application/json",
      },
    );
    // const Beacon = (window as any).Beacon;

    // Beacon("prefill", {
    //   email: email.value,
    //   subject: "Need help with install b2b pricing",
    //   text: `Hello, I need help with installing B2B pricing for the ${selectedTheme?.name} theme (ID: ${selectedTheme?.id})`,
    // });
    // Beacon("open");
  };
  useEffect(() => {
    if ((submitFetcher?.data as any)?.success) {
      submitSuccess.onChange(true);
    }
  }, [submitFetcher.data]); // eslint-disable-line
  return (
    <div
      className={`flex ${submitSuccess.value ? "flex-col justify-center" : ""} h-full`}
    >
      {submitSuccess.value ? (
        <ContactFinish />
      ) : (
        <Box width="100%" paddingInline="050">
          <InlineGrid columns={{ md: "2.6fr 1fr" }} gap="300">
            <BlockStack gap="300">
              <TextField
                value={shopify?.config?.shop}
                label="Store domain"
                autoComplete="off"
                disabled
              />
              <TextField
                label="Your email"
                autoComplete="off"
                value={email.value}
                onChange={email.onChange}
                error={email.error}
                disabled={fetcher.state !== "idle"}
              />
              <TextField
                label="Collaborator request code"
                autoComplete="off"
                value={collaboratorCode.value}
                onChange={collaboratorCode.onChange}
              />
              <BlockStack>
                <div className="flex gap-1">
                  <Text as="p">Theme to install</Text>
                  {fetcher.state !== "idle" && <Spinner size="small" />}
                </div>
                <Select
                  placeholder="-- select --"
                  label="Theme"
                  labelInline={true}
                  options={allThemes?.map((theme: any) => ({
                    label:
                      theme.name +
                      (theme.role === "main" ? " (Live theme)" : ""),
                    value: theme.id,
                  }))}
                  onChange={theme.onChange}
                  value={theme.value}
                  error={theme.error}
                />
              </BlockStack>
              <div className="flex justify-end mt-3 w-fit ml-auto">
                <Button
                  loading={submitFetcher.state === "submitting"}
                  fullWidth
                  variant="primary"
                  size="large"
                  onClick={handleSubmit}
                >
                  Submit
                </Button>
              </div>
            </BlockStack>

            <div className="flex items-center justify-center">
              <img
                className="w-[180px] h-[187px] max-w-full object-cover object-center flex-shrink-0"
                src="/svg/chat-bot-contact.svg"
                alt="Chat bot contact"
              />
            </div>
          </InlineGrid>
        </Box>
      )}
    </div>
  );
};

function ContactFinish() {
  return (
    <BlockStack gap="400">
      <div className="flex justify-center">
        <img
          className="w-[200px] h-[208px] max-w-full object-cover object-center flex-shrink-0"
          src="/svg/chat-bot-finish.svg"
          alt="Chat bot finish"
        />
      </div>

      <BlockStack gap="300" inlineAlign="center">
        <p className="text-[18px] md:text-[20px] font-semibold leading-6 text-[#202223] text-center">
          We have received your request for installation!
        </p>
        <p className="text-[14px] md:text-[15px] font-normal leading-normal text-[#616161] text-center max-w-[500px] w-full">
          We will contact you to request access for installation within a day,
          please check your email to approve the access so we can proceed with
          installation.
        </p>
      </BlockStack>
    </BlockStack>
  );
}
