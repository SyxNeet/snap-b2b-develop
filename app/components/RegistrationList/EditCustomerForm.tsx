import { useFetcher } from "@remix-run/react";
import { htmlToText } from "html-to-text";
import {
  BlockStack,
  Box,
  Button,
  Checkbox,
  ChoiceList,
  Divider,
  DropZone,
  InlineStack,
  Select,
  Spinner,
  Text,
  TextField,
} from "@shopify/polaris";
import { useCallback, useEffect, useState } from "react";
import { getCountries, getCountry } from "~/utils/helper";
import type {
  B2bCustomer,
  EditableFieldProps,
  QuestionAnswer,
} from "~/utils/interfaces/registration";

const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB

function EditableField({
  question,
  answer,
  onUpdate,
  countryValue,
  errors = {},
  customerStatus,
}: EditableFieldProps) {
  const { id, type, config } = question;
  const { value, urls = [] } = answer;
  const [uploadingFiles, setUploadingFiles] = useState<boolean[]>([]);
  const [fileError, setFileError] = useState<string>("");

  const handleFileUpload = useCallback(
    (index: number) => async (acceptedFiles: File[]) => {
      if (acceptedFiles.length === 0) return;

      const file = acceptedFiles[0];

      // Check file size
      if (file.size > MAX_FILE_SIZE) {
        setFileError(
          `File size exceeds 20MB limit. Current size: ${(file.size / 1024 / 1024).toFixed(2)}MB`,
        );
        return;
      }
      setFileError("");

      const formData = new FormData();
      formData.append("file", file);

      setUploadingFiles((prev) => {
        const newState = [...prev];
        newState[index] = true;
        return newState;
      });

      try {
        const uploadResponse = await fetch("/api/admin/file-upload-shopify", {
          method: "POST",
          body: formData,
        });

        if (!uploadResponse.ok) {
          throw new Error("File upload failed");
        }

        const uploadResult = await uploadResponse.json();
        const fileId = uploadResult.data?.fileCreate?.files?.[0]?.id;

        if (!fileId) {
          throw new Error("No file ID returned");
        }

        // Poll for file status
        let fileReady = false;
        let fileUrl = "";
        let attempts = 0;
        const maxAttempts = 30;

        while (!fileReady && attempts < maxAttempts) {
          await new Promise((resolve) => setTimeout(resolve, 2000));

          const statusResponse = await fetch("/api/admin/graphql-v2", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              query: `
                query FileStatusPoll($ids: [ID!]!) {
                  nodes(ids: $ids) {
                    ... on GenericFile {
                      id
                      url
                      fileStatus
                    }
                    ... on MediaImage {
                      id
                      fileStatus
                      image { url }
                    }
                  }
                }
              `,
              variables: { ids: [fileId] },
            }),
          });

          const statusResult = await statusResponse.json();
          const fileNode = statusResult.data?.data?.nodes?.[0];

          if (fileNode?.fileStatus === "READY") {
            fileReady = true;
            fileUrl = fileNode.url || fileNode.image?.url || "";
          }

          attempts++;
        }

        if (!fileReady || !fileUrl) {
          throw new Error("File processing timeout");
        }

        const newValue = Array.isArray(value) ? [...value] : [];
        const newUrls = urls ? [...urls] : [];

        newValue[index] = file.name;
        newUrls[index] = fileUrl;

        onUpdate(id, newValue, newUrls);
      } catch (error) {
        console.error("File upload error:", error);
        shopify.toast.show("File upload failed", { isError: true });
      } finally {
        setUploadingFiles((prev) => {
          const newState = [...prev];
          newState[index] = false;
          return newState;
        });
      }
    },
    [id, value, urls, onUpdate],
  );

  switch (type) {
    case "textResponse":
    case "paragraph":
      return (
        <TextField
          label={htmlToText(config.label)}
          value={
            customerStatus === "approved" && config.saveAs === "password"
              ? "**********"
              : value || ""
          }
          onChange={(newValue) => onUpdate(id, newValue)}
          multiline={type === "paragraph" ? 4 : undefined}
          placeholder={config.placeholder}
          type={
            config.saveAs === "password" && customerStatus === "approved"
              ? "password"
              : undefined
          }
          autoComplete="off"
          error={errors[id]}
          requiredIndicator={config.isRequired || config.required}
          disabled={
            customerStatus === "approved" &&
            (config.saveAs === "email" || config.saveAs === "password")
          }
        />
      );

    case "dropdown": {
      let options: { label: string; value: string }[] = [];

      if (config.dropType === "country") {
        const countries = getCountries();
        options = countries.map((country) => ({
          label: country.name,
          value: country.code,
        }));
      } else if (config.dropType === "state") {
        if (countryValue) {
          const country = getCountry(countryValue);
          if (country?.zones && country.zones.length > 0) {
            options = country.zones.map((zone) => ({
              label: zone.name,
              value: zone.code,
            }));
          }
        }
      } else {
        options =
          config.options?.map((opt: any) => ({
            label: opt.label || opt.value,
            value: opt.value,
          })) || [];
      }

      if (config.dropType === "state" && options.length === 0) {
        return null;
      }

      return (
        <Select
          label={htmlToText(config.label)}
          options={options}
          value={value || ""}
          onChange={(newValue) => onUpdate(id, newValue)}
          error={errors[id]}
          requiredIndicator={config.isRequired || config.required}
        />
      );
    }

    case "multipleChoice":
      return (
        <Box>
          <Text as="p" variant="bodyMd" fontWeight="medium">
            {htmlToText(config.label)}
            {(config.isRequired || config.required) && (
              <span style={{ color: "#bf0711" }}> *</span>
            )}
          </Text>
          <Box paddingBlockStart="200">
            <ChoiceList
              title=""
              choices={
                config.options?.map((opt: any) => ({
                  label: opt.label || opt.value,
                  value: opt.value,
                })) || []
              }
              selected={value ? [value] : []}
              onChange={(selected) => onUpdate(id, selected[0])}
              error={errors[id]}
            />
          </Box>
        </Box>
      );

    case "checkbox":
      return (
        <Box>
          <Text as="p" variant="bodyMd" fontWeight="medium">
            {htmlToText(config.label)}
            {(config.isRequired || config.required) && (
              <span style={{ color: "#bf0711" }}> *</span>
            )}
          </Text>
          <Box paddingBlockStart="200">
            <ChoiceList
              title=""
              allowMultiple
              choices={
                config.options?.map((opt: any) => ({
                  label: opt.label || opt.value,
                  value: opt.value,
                })) || []
              }
              selected={Array.isArray(value) ? value : []}
              onChange={(selected) => onUpdate(id, selected)}
              error={errors[id]}
            />
          </Box>
        </Box>
      );

    case "fileUpload": {
      // Normalize files array - handle various input formats
      let files: string[] = [];
      if (Array.isArray(value)) {
        files = value;
      } else if (typeof value === "string" && value) {
        files = [value];
      }

      const fileUrls = urls || [];

      return (
        <Box>
          <Text as="p" variant="bodyMd" fontWeight="medium">
            {htmlToText(config.label)}
            {(config.isRequired || config.required) && (
              <span style={{ color: "#bf0711" }}> *</span>
            )}
          </Text>
          {config.description && (
            <Box paddingBlockStart="100">
              <Text as="p" variant="bodySm" tone="subdued">
                {config.description}
              </Text>
            </Box>
          )}
          <Box paddingBlockStart="100">
            <Text as="p" variant="bodySm" tone="subdued">
              Maximum file size: {MAX_FILE_SIZE / 1024 / 1024}MB
            </Text>
          </Box>
          <Box paddingBlockStart="200">
            <BlockStack gap="200">
              {files.length > 0 ? (
                files.map((fileName: string, index: number) => (
                  <InlineStack
                    key={index}
                    gap="200"
                    align="space-between"
                    blockAlign="center"
                  >
                    <InlineStack gap="200" blockAlign="center">
                      {fileUrls[index] ? (
                        <a
                          href={fileUrls[index]}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            color: "#007AFF",
                            textDecoration: "underline",
                          }}
                        >
                          {fileName}
                        </a>
                      ) : (
                        <Text as="span">{fileName}</Text>
                      )}
                    </InlineStack>
                    <Box>
                      {uploadingFiles[index] ? (
                        <Spinner size="small" />
                      ) : (
                        <Button
                          size="slim"
                          onClick={() => {
                            const input = document.createElement("input");
                            input.type = "file";
                            input.onchange = (e) => {
                              const file = (e.target as HTMLInputElement)
                                .files?.[0];
                              if (file) handleFileUpload(index)([file]);
                            };
                            input.click();
                          }}
                        >
                          Replace file
                        </Button>
                      )}
                    </Box>
                  </InlineStack>
                ))
              ) : uploadingFiles[0] ? (
                <Box padding="400">
                  <InlineStack align="center" gap="200">
                    <Spinner size="small" />
                  </InlineStack>
                </Box>
              ) : (
                <DropZone
                  onDrop={handleFileUpload(0)}
                  accept="*/*"
                  type="file"
                  allowMultiple={false}
                >
                  <DropZone.FileUpload />
                </DropZone>
              )}
              {config.isAllowMultiple && files.length > 0 && (
                <DropZone
                  onDrop={handleFileUpload(files.length)}
                  accept="*/*"
                  type="file"
                  allowMultiple={false}
                >
                  <DropZone.FileUpload />
                </DropZone>
              )}
            </BlockStack>
          </Box>
          {(errors[id] || fileError) && (
            <Box paddingBlockStart="100">
              <Text as="p" tone="critical">
                {fileError || errors[id]}
              </Text>
            </Box>
          )}
        </Box>
      );
    }

    case "termAndCondition":
      return (
        <Box>
          <Checkbox
            label={
              <span>
                <span dangerouslySetInnerHTML={{ __html: config.label }} />
                {(config.isRequired || config.required) && (
                  <span style={{ color: "#bf0711" }}> *</span>
                )}
              </span>
            }
            checked={value || false}
            onChange={(checked) => onUpdate(id, checked)}
          />
          {errors[id] && (
            <Box paddingBlockStart="100">
              <Text as="p" tone="critical">
                {errors[id]}
              </Text>
            </Box>
          )}
        </Box>
      );

    default:
      return (
        <Box>
          <Text as="p" variant="bodyMd">
            {htmlToText(config.label)}
          </Text>
          <Text as="p" variant="bodyMd">
            {value}
          </Text>
        </Box>
      );
  }
}

interface EditCustomerFormProps {
  customer: B2bCustomer;
  sortedAnswers: any[];
  onCancel: () => void;
  onSuccess: () => void;
}

export function EditCustomerForm({
  customer,
  sortedAnswers,
  onCancel,
  onSuccess,
}: EditCustomerFormProps) {
  const fetcher = useFetcher();

  // Initialize answers based on sortedAnswers which now comes from latest form
  const [editedAnswers, setEditedAnswers] = useState<QuestionAnswer[]>(
    sortedAnswers.map((question) => {
      // Find existing answer from customer data
      const existingAnswer = customer.answers.find(
        (ans: any) => ans.id === question.id,
      );

      if (existingAnswer) {
        // Handle fileUpload value structure - normalize nested objects
        if (
          typeof existingAnswer.value === "object" &&
          existingAnswer.value?.value
        ) {
          return {
            id: question.id,
            value: existingAnswer.value.value,
            urls: existingAnswer.value.urls || existingAnswer.urls || [],
          };
        }
        if (existingAnswer.urls !== undefined) {
          return {
            id: question.id,
            value: existingAnswer.value,
            urls: existingAnswer.urls,
          };
        }
        return {
          id: question.id,
          value: existingAnswer.value,
        };
      }

      // New question without existing answer - initialize with empty value
      return {
        id: question.id,
        value: "",
        urls: question.type === "fileUpload" ? [] : undefined,
      };
    }),
  );
  const [fieldErrors, setFieldErrors] = useState<Record<number, string>>({});

  const submitting = fetcher.state !== "idle";

  // Handle success/error responses
  useEffect(() => {
    const data = fetcher.data as any;
    if (data?.success) {
      shopify.toast.show("Customer updated successfully", {
        duration: 3000,
      });
      onSuccess();
    } else if (data?.success === false) {
      shopify.toast.show(data?.error || "Failed to update customer", {
        isError: true,
      });
    }
  }, [fetcher.data, onSuccess]);

  // Centralized validation logic
  const validateField = useCallback((config: any, value: any): string => {
    // Check required fields (support both 'required' and 'isRequired' property names)
    const isRequired = config.isRequired || config.required;
    if (isRequired) {
      if (
        value === undefined ||
        value === null ||
        value === "" ||
        (Array.isArray(value) && value.length === 0)
      ) {
        return "This field is required";
      }
    }

    // Email validation - check format
    if (config.saveAs === "email" && value) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(value)) {
        return "Please enter a valid email address";
      }
    }

    // Phone validation - simple digits only, min 7 max 15
    if (config.saveAs === "phoneNumber" && value) {
      const phoneRegex = /^\d{7,15}$/;
      if (!phoneRegex.test(value)) {
        return "Phone must be 7-15 digits";
      }
    }

    // Password validation - minimum 8 characters
    if (config.saveAs === "password" && value) {
      if (value.length < 8) {
        return "Password must be at least 8 characters";
      }
    }

    return "";
  }, []);

  const handleUpdateField = useCallback(
    (questionId: number, newValue: any, newUrls?: string[]) => {
      setEditedAnswers((prev) =>
        prev.map((answer) =>
          answer.id === questionId
            ? {
                ...answer,
                value: newValue,
                ...(newUrls !== undefined && { urls: newUrls }),
              }
            : answer,
        ),
      );

      // Validate field in real-time
      const question = sortedAnswers?.find((a) => a.id === questionId);
      if (question) {
        const error = validateField(question.config, newValue);

        // Update or clear error
        setFieldErrors((prev) => {
          const newErrors = { ...prev };
          if (error) {
            newErrors[questionId] = error;
          } else {
            delete newErrors[questionId];
          }
          return newErrors;
        });
      }
    },
    [sortedAnswers, validateField],
  );

  const validateFields = useCallback(() => {
    const errors: Record<number, string> = {};

    sortedAnswers?.forEach(({ id, config }) => {
      if (!id) return;

      const answer = editedAnswers.find((a) => a.id === id);
      const error = validateField(config, answer?.value);

      if (error) {
        errors[id] = error;
      }
    });

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }, [sortedAnswers, editedAnswers, validateField]);

  const handleSave = useCallback(() => {
    if (!validateFields()) {
      shopify.toast.show("Please fix the errors before saving", {
        isError: true,
      });
      return;
    }

    const formData = new FormData();
    formData.append("action", "update-customer");
    formData.append(
      "data",
      JSON.stringify({
        customerId: customer.id,
        updatedAnswers: editedAnswers,
      }),
    );

    fetcher.submit(formData, {
      method: "POST",
    });
  }, [customer.id, editedAnswers, fetcher, validateFields]);

  // Get country value for state dropdown dependency
  const countryQuestion = customer?.form?.questions?.find(
    (q: any) => q.config?.dropType === "country",
  );
  const countryAnswer = editedAnswers.find((a) => a.id === countryQuestion?.id);
  const countryValue = countryAnswer?.value;

  useEffect(() => {
    let hasChanges = false;
    const updates: { id: number; value: string }[] = [];

    sortedAnswers.forEach((question) => {
      if (question.type !== "dropdown") return;

      const answer = editedAnswers.find((a) => a.id === question.id);
      if (answer?.value) return;

      // Calculate options
      let options: { label: string; value: string }[] = [];
      if (question.config.dropType === "country") {
        options = getCountries().map((c) => ({
          label: c.name,
          value: c.code,
        }));
      } else if (question.config.dropType === "state") {
        if (countryValue) {
          const country = getCountry(countryValue);
          if (country && country.zones && country.zones.length > 0) {
            options = country.zones.map((z) => ({
              label: z.name,
              value: z.code,
            }));
          }
        }
      } else {
        options =
          question.config.options?.map((opt: any) => ({
            label: opt.label || opt.value,
            value: opt.value,
          })) || [];
      }

      // Auto-select first option if exists
      if (options.length > 0) {
        hasChanges = true;
        updates.push({ id: question.id, value: options[0].value });
      }
    });

    if (hasChanges) {
      setEditedAnswers((prev) =>
        prev.map((a) => {
          const update = updates.find((u) => u.id === a.id);
          return update ? { ...a, value: update.value } : a;
        }),
      );
    }
  }, [editedAnswers, countryValue, sortedAnswers]);

  return (
    <>
      <Box padding="400">
        <BlockStack gap="400">
          {sortedAnswers?.map(({ config, type, value, id, urls }) => {
            if (!id || !type) return null;

            const questionId: number = id;
            const questionType: string = type;

            const answer = editedAnswers.find((a) => a.id === questionId) || {
              id: questionId,
              value,
              urls: urls || [],
            };
            return (
              <EditableField
                key={questionId}
                question={{ id: questionId, type: questionType, config }}
                answer={answer}
                onUpdate={handleUpdateField}
                countryValue={countryValue}
                errors={fieldErrors}
                customerStatus={customer.status}
              />
            );
          })}
        </BlockStack>
      </Box>
      <Divider />
      <Box padding="400">
        <InlineStack align="end" gap="400">
          <Button onClick={onCancel} disabled={submitting}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSave} loading={submitting}>
            Save
          </Button>
        </InlineStack>
      </Box>
    </>
  );
}
