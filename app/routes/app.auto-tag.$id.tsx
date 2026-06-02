import { zodResolver } from "@hookform/resolvers/zod";
import {
  useActionData,
  useLoaderData,
  useNavigate,
  useNavigation,
  useSubmit,
} from "@remix-run/react";
import { SaveBar, useAppBridge } from "@shopify/app-bridge-react";
import { BlockStack, Button, Layout, Page } from "@shopify/polaris";
import { useCallback, useEffect, useMemo, useRef } from "react";
import type { SubmitHandler } from "react-hook-form";
import { useFieldArray, useForm } from "react-hook-form";
import { z } from "zod";
import { action } from "~/modules/auto-tag/backend/action";
import { loader } from "~/modules/auto-tag/backend/loader";
import Actions from "~/modules/auto-tag/client/components/Actions";
import CardSection from "~/modules/auto-tag/client/components/CardSection";
import Conditions from "~/modules/auto-tag/client/components/Conditions";
import GeneralSettings from "~/modules/auto-tag/client/components/GeneralSettings";
import StartWhen from "~/modules/auto-tag/client/components/StartWhen";
import WorkflowDetail from "~/modules/auto-tag/client/components/WorkflowDetail";
import { SAVE_BAR_ID } from "~/utils/constants";

const AutoTag = () => {
  const submit = useSubmit();
  const actionData = useActionData();
  const navigation = useNavigation();
  const navigate = useNavigate();
  const shopify = useAppBridge();
  const { autoTagRule, isEdit, isDuplicate } = useLoaderData<typeof loader>();

  const schema = useMemo(
    () =>
      z
        .object({
          ruleName: z.string().refine((v) => v.trim().length > 0, {
            message: "Cannot leave blank",
          }),
          priority: z.string().refine((v) => /^\d+$/.test(v) && v.length > 0, {
            message: "Cannot leave blank",
          }),
          eventStart: z.enum([
            "customer_created",
            "order_created",
            "order_paid",
            "order_fulfilled",
            "order_canceled",
          ]),
          combination: z.enum(["AND", "OR"]),
          conditions: z
            .array(
              z.object({
                type: z.enum([
                  "default_field",
                  "customer_account",
                  "customer_shipping_address",
                  "customer_billing_address",
                  "product_info",
                  "order_info",
                ]),
                field: z.enum([
                  // Default field options
                  "display_name",
                  "email",
                  "customer_tags",
                  // Customer account options
                  "order_items",
                  "total_spent",
                  // Address options
                  "city",
                  "country",
                  "province",
                  "postcode",
                  // Product info options
                  "product_name",
                  "sku",
                  // Order info options
                  "number_of_product",
                  "order_quantity",
                  "order_amount",
                ]),
                operator: z.enum([
                  "contains",
                  "does_not_contains",
                  "is_equal_to",
                  "is_not_equal_to",
                  "greater_than",
                  "less_than",
                  "equal_to",
                  "not_equal_to",
                ]),
                value: z.string().refine((v) => v.trim().length > 0, {
                  message: "Cannot leave blank",
                }),
              }),
            )
            .min(1, "At least one condition is required"),
          actions: z
            .array(
              z.object({
                actionType: z.string().refine((v) => v.trim().length > 0, {
                  message: "Cannot leave blank",
                }),
                tagsInput: z.string().refine((v) => v.trim().length > 0, {
                  message: "Cannot leave blank",
                }),
                autoSchedule: z.boolean(),
                scheduleType: z.enum(["number", "date"]).optional(),
                afterNumber: z.string().optional(),
                afterUnit: z.enum(["Minutes", "Hours", "Days"]).optional(),
                scheduleDate: z.string().optional(),
                autoAction: z.string().optional(),
                newTag: z.string().optional(),
              }),
            )
            .min(1, "At least one action is required"),
        })
        .superRefine((val, ctx) => {
          // Validate each action's auto schedule fields
          val.actions.forEach((action, actionIndex) => {
            if (
              action.actionType === "add_customer_tag" &&
              action.autoSchedule &&
              action.scheduleType === "number"
            ) {
              if (
                !action.afterNumber ||
                action.afterNumber.trim().length === 0
              ) {
                ctx.addIssue({
                  code: z.ZodIssueCode.custom,
                  path: ["actions", actionIndex, "afterNumber"],
                  message: "Cannot leave blank",
                });
              } else if (
                !/^(?:\d+|\d*\.\d+)$/.test(action.afterNumber) ||
                parseFloat(action.afterNumber) <= 0
              ) {
                ctx.addIssue({
                  code: z.ZodIssueCode.custom,
                  path: ["actions", actionIndex, "afterNumber"],
                  message: "Must be a positive number",
                });
              }
              if (action.autoAction !== "Remove") {
                if (!action.newTag || action.newTag.trim().length === 0) {
                  ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ["actions", actionIndex, "newTag"],
                    message: "Cannot leave blank",
                  });
                }
              }
            }
            if (
              action.actionType === "add_customer_tag" &&
              action.autoSchedule &&
              action.scheduleType === "date"
            ) {
              if (
                !action.scheduleDate ||
                action.scheduleDate.trim().length === 0
              ) {
                ctx.addIssue({
                  code: z.ZodIssueCode.custom,
                  path: ["actions", actionIndex, "scheduleDate"],
                  message: "Cannot leave blank",
                });
              }
              if (action.autoAction !== "Remove") {
                if (!action.newTag || action.newTag.trim().length === 0) {
                  ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ["actions", actionIndex, "newTag"],
                    message: "Cannot leave blank",
                  });
                }
              }
            }
          });
        }),
    [],
  );

  type FormValues = z.infer<typeof schema>;

  // Get default values based on whether we're editing, creating, or duplicating
  const getDefaultValues = useMemo(() => {
    if ((isEdit || isDuplicate) && autoTagRule) {
      return {
        ruleName: autoTagRule.ruleName,
        priority: autoTagRule.priority.toString(),
        eventStart: autoTagRule.eventStart as any,
        combination: autoTagRule.combination as "AND" | "OR",
        conditions: autoTagRule.conditions,
        actions: autoTagRule.actions.map((action: any) => ({
          ...action,
          scheduleDate: action.scheduleDate || "",
        })),
      };
    }

    return {
      ruleName: "",
      priority: "",
      eventStart: "customer_created" as const,
      combination: "AND" as const,
      conditions: [
        {
          type: "default_field" as const,
          field: "display_name" as const,
          operator: "contains" as const,
          value: "",
        },
      ],
      actions: [
        {
          actionType: "add_customer_tag",
          tagsInput: "",
          autoSchedule: false,
          scheduleType: "number" as const,
          afterNumber: "",
          afterUnit: "Minutes" as const,
          scheduleDate: "",
          autoAction: "Update to",
          newTag: "",
        },
      ],
    };
  }, [isEdit, isDuplicate, autoTagRule]); // Need full autoTagRule for proper memoization

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
    watch,
    setError,
    clearErrors,
    setValue,
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: getDefaultValues,
    mode: "onSubmit",
    reValidateMode: "onChange",
  });

  // Field refs for scrolling to errors
  const fieldRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});

  // Helper function to scroll to error field
  const scrollToErrorField = (errorKey: string) => {
    // Handle nested errors (conditions, actions)
    if (errorKey === "conditions") {
      // This will be handled by the client-side validation useEffect
      return;
    } else if (errorKey === "actions") {
      // This will be handled by the client-side validation useEffect
      return;
    } else {
      // Handle simple field errors (ruleName, priority)
      const errorElement = fieldRefs.current[errorKey];
      if (errorElement) {
        errorElement.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }
    }
  };

  // Scroll to first error when errors change (client-side validation)
  useEffect(() => {
    console.log("Errors changed:", errors);
    if (Object.keys(errors).length > 0) {
      // Find first error field
      const firstErrorKey = Object.keys(errors)[0];

      // Handle nested errors (conditions, actions)
      if (
        firstErrorKey === "conditions" &&
        errors.conditions &&
        Array.isArray(errors.conditions)
      ) {
        const firstErrorIndex = errors.conditions.findIndex(
          (condition: any) => condition?.value?.message,
        );
        if (firstErrorIndex !== -1) {
          const errorElement =
            fieldRefs.current[`conditions.${firstErrorIndex}.value`];
          if (errorElement) {
            errorElement.scrollIntoView({
              behavior: "smooth",
              block: "center",
            });
          }
        }
      } else if (
        firstErrorKey === "actions" &&
        errors.actions &&
        Array.isArray(errors.actions)
      ) {
        const firstErrorIndex = errors.actions.findIndex(
          (action: any) =>
            action?.tagsInput?.message ||
            action?.afterNumber?.message ||
            action?.scheduleDate?.message ||
            action?.newTag?.message,
        );
        if (firstErrorIndex !== -1) {
          // Find which field in the action has error
          const action = errors.actions[firstErrorIndex];
          let errorField = "";
          if (action?.tagsInput?.message) errorField = "tagsInput";
          else if (action?.afterNumber?.message) errorField = "afterNumber";
          else if (action?.scheduleDate?.message) errorField = "scheduleDate";
          else if (action?.newTag?.message) errorField = "newTag";

          const errorElement =
            fieldRefs.current[`actions.${firstErrorIndex}.${errorField}`];
          if (errorElement) {
            errorElement.scrollIntoView({
              behavior: "smooth",
              block: "center",
            });
          }
        }
      } else {
        // Handle simple field errors (ruleName, priority)
        const errorElement = fieldRefs.current[firstErrorKey];
        if (errorElement) {
          errorElement.scrollIntoView({
            behavior: "smooth",
            block: "center",
          });
        }
      }
    }
  }, [errors]);

  const { fields, append, remove } = useFieldArray({
    control,
    name: "conditions",
  });

  const {
    fields: actionFields,
    append: appendAction,
    remove: removeActionField,
  } = useFieldArray({
    control,
    name: "actions",
  });

  const conditions = watch("conditions");
  const actions = watch("actions");
  const eventStart = watch("eventStart");

  const eventOptions = [
    { label: "Customer Created", value: "customer_created" },
    { label: "Order Created", value: "order_created" },
    { label: "Order Paid", value: "order_paid" },
    { label: "Order Fulfilled", value: "order_fulfilled" },
    { label: "Order Canceled", value: "order_canceled" },
  ];

  // Dynamic condition type options based on selected event
  const conditionTypeOptions = useMemo(() => {
    const orderEvents = [
      "order_created",
      "order_paid",
      "order_fulfilled",
      "order_canceled",
    ];

    if (orderEvents.includes(eventStart)) {
      return [
        { label: "Customer Account", value: "customer_account" },
        {
          label: "Customer Shipping Address",
          value: "customer_shipping_address",
        },
        {
          label: "Customer Billing Address",
          value: "customer_billing_address",
        },
        { label: "Product Info", value: "product_info" },
        { label: "Order Info", value: "order_info" },
      ];
    }

    // Default for customer_created event
    return [{ label: "Default field", value: "default_field" }];
  }, [eventStart]);

  // Dynamic field options based on condition type
  const getFieldOptions = (conditionType: string) => {
    switch (conditionType) {
      case "customer_account":
        return [
          { label: "Display name", value: "display_name" },
          { label: "Email", value: "email" },
          { label: "Customer tags", value: "customer_tags" },
          { label: "Order items", value: "order_items" },
          { label: "Total spent", value: "total_spent" },
        ];
      case "customer_shipping_address":
        return [
          { label: "City", value: "city" },
          { label: "Country", value: "country" },
          { label: "Province", value: "province" },
          { label: "Postcode", value: "postcode" },
        ];
      case "customer_billing_address":
        return [
          { label: "City", value: "city" },
          { label: "Country", value: "country" },
          { label: "Province", value: "province" },
          { label: "Postcode", value: "postcode" },
        ];
      case "product_info":
        return [
          { label: "Product name", value: "product_name" },
          { label: "SKU", value: "sku" },
        ];
      case "order_info":
        return [
          // { label: "Number of product", value: "number_of_product" },
          { label: "Order quantity", value: "order_quantity" },
          { label: "Order amount", value: "order_amount" },
        ];
      case "default_field":
      default:
        return [
          { label: "Display name", value: "display_name" },
          { label: "Email", value: "email" },
          { label: "Customer tags", value: "customer_tags" },
        ];
    }
  };

  const operatorOptions = [
    { label: "Contains", value: "contains" },
    { label: "Does not contains", value: "does_not_contains" },
    { label: "Is equal to", value: "is_equal_to" },
    { label: "Is not equal to", value: "is_not_equal_to" },
  ];

  const amountOperatorOptions = [
    { label: "Greater than", value: "greater_than" },
    { label: "Greater than or equal to", value: "greater_than_or_equal_to" },
    { label: "Less than", value: "less_than" },
    { label: "Less than or equal to", value: "less_than_or_equal_to" },
  ];

  // Let user complete logic later: map operator options by field
  const getOperatorOptions = (field: string) => {
    // TODO: The user will complete this function based on selected field
    // Default: return the common operator options
    switch (field) {
      case "customer_tags":
        return [
          { label: "Contains", value: "contains" },
          { label: "Does not contains", value: "does_not_contains" },
        ];
      case "total_spent":
        return amountOperatorOptions;
      case "order_quantity":
        return amountOperatorOptions;
      case "order_amount":
        return amountOperatorOptions;

      default:
        return operatorOptions;
    }
  };

  const unitOptions = [
    { label: "Minutes", value: "Minutes" },
    { label: "Hours", value: "Hours" },
    { label: "Days", value: "Days" },
  ];

  const addCondition = () => {
    const orderEvents = [
      "order_created",
      "order_paid",
      "order_fulfilled",
      "order_canceled",
    ];
    const defaultType = orderEvents.includes(eventStart)
      ? "customer_account"
      : "default_field";
    const defaultField = orderEvents.includes(eventStart)
      ? "display_name"
      : "display_name";

    append({
      type: defaultType,
      field: defaultField,
      operator: "contains",
      value: "",
    });
  };

  const resetConditionsOnEventChange = (newEventStart: string) => {
    const orderEvents = [
      "order_created",
      "order_paid",
      "order_fulfilled",
      "order_canceled",
    ];

    // Determine the new default condition type and field based on event
    const defaultType = orderEvents.includes(newEventStart)
      ? "customer_account"
      : "default_field";
    const defaultField = "display_name";
    const defaultOperator = "contains";

    // // // Reset all existing conditions to match the new event type
    // conditions.forEach((_, index) => {
    //   setValue(`conditions.${index}.type`, defaultType, {
    //     shouldDirty: true,
    //     shouldValidate: true,
    //   });
    //   setValue(`conditions.${index}.field`, defaultField, {
    //     shouldDirty: true,
    //     shouldValidate: true,
    //   });
    //   setValue(`conditions.${index}.operator`, defaultOperator, {
    //     shouldDirty: true,
    //     shouldValidate: true,
    //   });
    // });

    setValue(
      "conditions",
      [
        {
          type: defaultType,
          field: defaultField,
          operator: defaultOperator,
          value: "",
        },
      ],
      { shouldDirty: true },
    );

    if (newEventStart === "customer_created") {
      actions.forEach((action: any, index: number) => {
        setValue(`actions.${index}.actionType`, "add_customer_tag", {
          shouldDirty: true,
        });
      });
    } else if (newEventStart === "order_created") {
      actions.forEach((action: any, index: number) => {
        setValue(`actions.${index}.actionType`, "add_customer_tag", {
          shouldDirty: true,
        });
      });
    }
  };

  const removeCondition = (index: number) => {
    // Only allow removal if there are more than 1 conditions
    if (fields.length > 1) {
      remove(index);
    }
  };

  const addAction = () => {
    appendAction({
      actionType: "add_customer_tag",
      tagsInput: "",
      autoSchedule: false,
      scheduleType: "number",
      afterNumber: "",
      afterUnit: "Minutes",
      scheduleDate: "",
      autoAction: "Update to",
      newTag: "",
    });

    // Scroll to the new action after it's been added
    setTimeout(() => {
      const newActionIndex = actionFields.length; // This will be the index of the newly added action
      const newActionElement = fieldRefs.current[`action.${newActionIndex}`];
      if (newActionElement) {
        newActionElement.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }
    }, 100); // Small delay to ensure the DOM is updated
  };

  const removeAction = (index: number) => {
    removeActionField(index);
  };

  const handleSave = useCallback(() => {
    shopify.saveBar.hide(SAVE_BAR_ID);
    shopify.toast.show("Save successfully");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDiscard = useCallback(() => {
    shopify.saveBar.hide(SAVE_BAR_ID);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSubmit: SubmitHandler<FormValues> = (data) => {
    // Clear any existing server-side errors before submitting
    clearErrors("priority");

    // Trim ruleName on submit while allowing spaces during typing
    const sanitizedData = {
      ...data,
      ruleName: data.ruleName?.trim?.() ?? data.ruleName,
    };

    const formData = new FormData();
    formData.append("data", JSON.stringify(sanitizedData));
    // Add isDuplicate flag to form data
    if (isDuplicate) {
      formData.append("isDuplicate", "true");
    }

    submit(formData, { method: "post" });
  };

  const handleToggleStatus = () => {
    const formData = new FormData();
    formData.append("actionType", "toggleStatus");

    submit(formData, { method: "post" });
  };

  // Reset form with loaded data when switching between edit/create/duplicate modes
  // Only reset when the autoTagRule data actually changes (not on every render)
  useEffect(() => {
    // Don't reset if there are validation errors from server
    if (
      actionData &&
      typeof actionData === "object" &&
      "fieldErrors" in actionData &&
      actionData.fieldErrors
    ) {
      return;
    }

    if ((isEdit || isDuplicate) && autoTagRule) {
      // Only reset if we have actual data and we're in edit or duplicate mode
      reset(getDefaultValues);
    } else if (!isEdit && !isDuplicate) {
      // Only reset for create mode on initial load
      reset(getDefaultValues);
    }
  }, [isEdit, isDuplicate, autoTagRule, reset, getDefaultValues, actionData]); // Include actionData to prevent reset when there are errors

  // Handle action response for both edit and create operations
  useEffect(() => {
    if (actionData) {
      const data = actionData as {
        success?: boolean;
        error?: string;
        fieldErrors?: { [key: string]: string };
        redirect?: string;
        message?: string;
      };

      if (data.success === false && data.fieldErrors) {
        // Handle server-side validation errors
        // Don't hide SaveBar when there are errors - keep it visible
        Object.entries(data.fieldErrors).forEach(([field, message]) => {
          setError(field as keyof FormValues, {
            type: "server",
            message: message,
          });
        });

        // Scroll to first error field after setting errors
        setTimeout(() => {
          if (data.fieldErrors) {
            const firstErrorField = Object.keys(data.fieldErrors)[0];
            scrollToErrorField(firstErrorField);
          }
        }, 100); // Small delay to ensure DOM is updated
      } else if (data.success && isEdit) {
        // For status toggle operations, reload the page to get updated data
        if (
          data.message &&
          (data.message.includes("activated") ||
            data.message.includes("deactivated"))
        ) {
          window.location.reload();
        } else {
          // Hide SaveBar only on successful edit operations
          handleSave();
        }
      } else if (data.success) {
        if (data.redirect) {
          handleSave();
          navigate(data.redirect as string);
        }
      }
    }
  }, [actionData, isEdit, setError, navigate, handleSave]);

  return (
    <Page
      title={
        isEdit
          ? "Edit auto tag rule"
          : isDuplicate
            ? "Duplicate auto tag rule"
            : "Create auto tag rule"
      }
      backAction={{
        content: "Auto tag rules",
        onAction: async () => {
          await shopify.saveBar.leaveConfirmation();
          navigate("/app/auto-tag/list");
        },
      }}
      secondaryActions={
        isEdit && autoTagRule && !isDuplicate ? (
          <Button
            onClick={handleToggleStatus}
            loading={navigation.state === "submitting"}
            disabled={navigation.state === "submitting"}
          >
            {autoTagRule.status === "ACTIVE" ? "Deactivate" : "Activate"}
          </Button>
        ) : (
          []
        )
      }
    >
      <SaveBar id={SAVE_BAR_ID} open={isDirty || isDuplicate}>
        <button
          variant="primary"
          onClick={handleSubmit((data) => {
            onSubmit(data);
          })}
          loading={navigation.state === "submitting" ? "true" : undefined}
          disabled={navigation.state === "submitting"}
        >
          {navigation.state === "submitting" ? "Saving..." : "Save"}
        </button>
        <button
          onClick={() => {
            reset();
            handleDiscard();
          }}
          loading={navigation.state === "submitting" ? "true" : undefined}
          disabled={navigation.state === "submitting"}
        >
          Discard
        </button>
      </SaveBar>
      <Layout>
        <Layout.Section>
          <BlockStack gap="500">
            {/* General settings */}
            <CardSection title="General settings">
              <GeneralSettings
                control={control}
                errors={errors}
                fieldRefs={fieldRefs}
              />
            </CardSection>

            {/* Start when */}
            <CardSection title="Start when">
              <StartWhen
                control={control}
                eventOptions={eventOptions}
                setValue={setValue}
                resetConditionsOnEventChange={resetConditionsOnEventChange}
              />
            </CardSection>

            {/* Check if */}
            <CardSection title="Check if">
              <Conditions
                control={control as any}
                errors={errors}
                fieldArray={{ fields, append, remove } as any}
                conditionTypeOptions={conditionTypeOptions}
                getFieldOptions={getFieldOptions}
                getOperatorOptions={getOperatorOptions}
                addCondition={addCondition}
                removeCondition={removeCondition}
                setValue={setValue as any}
                fieldRefs={fieldRefs}
              />
            </CardSection>

            {/* Action */}
            <div className="mb-5">
              <CardSection title="Action">
                <Actions
                  control={control}
                  errors={errors}
                  unitOptions={unitOptions}
                  actionFields={actionFields}
                  addAction={addAction}
                  removeAction={removeAction}
                  fieldRefs={fieldRefs}
                  setValue={setValue}
                  triggerEvent={watch("eventStart")}
                />
              </CardSection>
            </div>
          </BlockStack>
        </Layout.Section>

        {/* Workflow detail */}
        <Layout.Section variant="oneThird">
          <BlockStack gap="500">
            <CardSection title="Workflow details">
              <WorkflowDetail
                eventStart={watch("eventStart")}
                combination={watch("combination")}
                conditions={conditions}
                actions={actions}
              />
            </CardSection>
          </BlockStack>
        </Layout.Section>
      </Layout>
    </Page>
  );
};

export default AutoTag;

export { action, loader };
