import { useFetcher } from "@remix-run/react";
import { Modal, TitleBar } from "@shopify/app-bridge-react";
import { htmlToText } from "html-to-text";
import {
  BlockStack,
  Box,
  Button,
  Divider,
  InlineStack,
  Text,
} from "@shopify/polaris";
import React, { useCallback, useMemo, useState } from "react";
import { getFullAnswers } from "~/utils/helper";
import type { B2bCustomer, Form } from "~/utils/interfaces/registration";
import { EditCustomerForm } from "./EditCustomerForm";

export function FormDetailRegistrationListModal({
  customer,
  latestForm,
}: {
  customer: B2bCustomer;
  latestForm?: Form;
}) {
  const fetcher = useFetcher();
  const [isEditMode, setIsEditMode] = useState(false);

  const submitting = fetcher.state !== "idle";

  const checkLoading = (action: string) => {
    return submitting && (fetcher.json as any)?.action?.startsWith(action);
  };

  const onSubmit = (action: string) => {
    fetcher.submit(
      {
        action,
        data: { ids: [customer?.id] },
      },
      {
        method: "POST",
        encType: "application/json",
      },
    );
  };

  // Use getFullAnswers helper with latest form
  const fullAnswers = useMemo(() => {
    if (!customer) return [];
    return getFullAnswers(customer, latestForm);
  }, [customer, latestForm]);

  const sortedAnswers = useMemo(() => {
    const requiredField = ["firstName", "lastName", "email", "password"];
    return fullAnswers?.sort((a: any, b: any) => {
      const aIndex = requiredField.indexOf(a.config.saveAs);
      const bIndex = requiredField.indexOf(b.config.saveAs);
      if (aIndex === -1 && bIndex === -1) return 0;
      if (aIndex === -1 && bIndex !== 1) return 1;
      if (aIndex !== -1 && bIndex === -1) return -1;
      return aIndex - bIndex;
    });
  }, [fullAnswers]);

  const handleCancelEdit = useCallback(() => {
    setIsEditMode(false);
  }, []);

  const handleSuccessEdit = useCallback(() => {
    shopify.modal.hide("form-b2b-customer-modal");
    setIsEditMode(false);
  }, []);

  const handleModalHide = useCallback(() => {
    setIsEditMode(false);
  }, []);

  return (
    <Modal id="form-b2b-customer-modal" onHide={handleModalHide}>
      <TitleBar title={isEditMode ? "Edit Customer" : "Form detail"} />
      {customer && (
        <>
          {isEditMode ? (
            <EditCustomerForm
              key={customer.id}
              customer={customer}
              sortedAnswers={sortedAnswers || []}
              onCancel={handleCancelEdit}
              onSuccess={handleSuccessEdit}
            />
          ) : (
            <>
              <Box padding="400">
                <BlockStack gap="300">
                  {sortedAnswers?.map((question: any) => {
                    const { config, type, value, id, urls } = question;
                    const requiredField = [
                      "firstName",
                      "lastName",
                      "email",
                      "password",
                    ];

                    // Handle fileUpload value structure (nested { value, urls } or flat value + urls)
                    const displayValue =
                      type === "fileUpload" &&
                      typeof value === "object" &&
                      value?.value !== undefined
                        ? value.value
                        : value;

                    const fileUrls =
                      type === "fileUpload" &&
                      typeof value === "object" &&
                      value?.urls
                        ? value.urls
                        : urls;

                    return (
                      <InlineStack key={id} gap="200" align="space-between">
                        <Text as="p" variant="bodyMd">
                          {htmlToText(config.label)}
                        </Text>

                        {type === "fileUpload" &&
                        fileUrls &&
                        fileUrls.length > 0 ? (
                          <BlockStack gap="100">
                            {fileUrls.map((url: string, index: number) => {
                              const fileName = Array.isArray(displayValue)
                                ? displayValue[index]
                                : index === 0
                                  ? displayValue
                                  : "";
                              return (
                                <a
                                  key={index}
                                  href={url || ""}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{
                                    color: "#007AFF",
                                    textDecoration: "underline",
                                    display: "block",
                                    textAlign: "right",
                                  }}
                                >
                                  {fileName || `File ${index + 1}`}
                                </a>
                              );
                            })}
                          </BlockStack>
                        ) : (
                          <Text
                            as="p"
                            variant="bodyMd"
                            fontWeight={
                              requiredField.includes(config.saveAs)
                                ? "semibold"
                                : "regular"
                            }
                          >
                            {config.saveAs === "password"
                              ? "**********"
                              : type === "checkbox"
                                ? Array.isArray(displayValue)
                                  ? displayValue.map(
                                      (item: any, index: number) => (
                                        <React.Fragment key={index}>
                                          {item}
                                          <br />
                                        </React.Fragment>
                                      ),
                                    )
                                  : null
                                : type === "termAndCondition"
                                  ? displayValue
                                    ? "Check"
                                    : "Uncheck"
                                  : displayValue}
                          </Text>
                        )}
                      </InlineStack>
                    );
                  })}
                </BlockStack>
              </Box>

              <Divider />

              <Box padding="400">
                <InlineStack align="end" gap="400">
                  <Button onClick={() => setIsEditMode(true)}>Edit</Button>

                  <Button
                    disabled={customer?.status !== "pending"}
                    loading={checkLoading("reject")}
                    onClick={() => onSubmit("reject")}
                  >
                    Reject
                  </Button>

                  <Button
                    loading={checkLoading("approve")}
                    disabled={customer?.status === "approved"}
                    variant="primary"
                    onClick={() => onSubmit("approve")}
                  >
                    Approve
                  </Button>
                </InlineStack>
              </Box>
            </>
          )}
        </>
      )}
    </Modal>
  );
}
