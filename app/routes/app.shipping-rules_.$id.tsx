import { zodResolver } from "@hookform/resolvers/zod";
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/node";
import {
  json,
  useActionData,
  useLoaderData,
  useNavigate,
  useNavigation,
  useSubmit,
} from "@remix-run/react";
import { SaveBar } from "@shopify/app-bridge-react";
import {
  ActiveDatesCard,
  AppProvider as DiscountProvider,
} from "@shopify/discount-app-components";
import { Badge, BlockStack, Box, Button, Layout, Page } from "@shopify/polaris";
import { useEffect, useRef } from "react";
import { type FieldErrors, FormProvider, useForm } from "react-hook-form";
import * as z from "zod";
import { ApplyCustomerShippingRule } from "~/components/ShippingRule/ApplyCustomerShippingRule";
import { GeneralSettings } from "~/components/ShippingRule/GeneralSettings";
import ShippingConditions from "~/components/ShippingRule/ShippingConditions";
import UsageLimits from "~/components/ShippingRule/UsageLimits";
import {
  activateShippingRule,
  createShippingRule,
  deactivateShippingRule,
  getAllShippingRules,
  getShippingRule,
  updateShippingRule,
} from "~/services/shipping-rule.server";
import { upsertAppMetafields } from "~/services/shopify-metafields.server";
import { authenticate } from "~/services/shopify.server";
import { SAVE_BAR_ID } from "~/utils/constants";

const commonRateItemFields = z.object({
  from: z.number().positive(),
  to: z.number(),
  rateCalculation: z.enum(["PERCENTAGE", "AMOUNT"]),
  value: z.number(),
});

const RateRangeItemWithoutUnit = commonRateItemFields
  .superRefine((data, ctx) => {
    if (data.to > 0 && data.from > data.to) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `To number can not be under ${data.from}`,
        path: ["to"],
      });
    }
  })
  .refine(
    (data) => {
      if (data.rateCalculation === "PERCENTAGE") {
        return data.value <= 100;
      }
      return true;
    },
    {
      message: "Value can not be greater than 100",
      path: ["value"],
    },
  );

export type RateRangeItem =
  | z.infer<typeof RateRangeItemWithoutUnit>
  | z.infer<typeof RateRangeItemWithUnit>;

const RateRangeItemWithUnit = commonRateItemFields
  .extend({
    unit: z.enum(["kg", "g", "lb", "oz"]),
  })
  .superRefine((data, ctx) => {
    if (data.to > 0 && data.from > data.to) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `To number can not be under ${data.from}`,
        path: ["to"],
      });
    }
  });

const BaseSchema = z.object({
  name: z.string().min(1, "Can not leave blank"),
  priority: z.number({
    message: "Can not leave blank",
  }),
  applyToCustomerType: z.enum([
    "ALL_CUSTOMERS",
    "LOGGED_IN_CUSTOMERS",
    "NON_LOGGED_IN_CUSTOMERS",
    "SPECIFIC_CUSTOMERS",
    "CUSTOMER_HAS_TAGS",
  ]),
  applyToCustomerValue: z.array(z.any()),
  limitAppliedInTotal: z.boolean().optional(),
  limitAppliedInTotalValue: z
    .string()
    .optional()
    .nullable()
    .refine(
      (value) => {
        if (value) {
          return +value > 0;
        }
        return true;
      },
      {
        message: "Number must be greater than 0",
      },
    ),
  limitAppliedPerCustomer: z.boolean().optional(),
  limitAppliedPerCustomerValue: z
    .string()
    .optional()
    .nullable()
    .refine(
      (value) => {
        if (value) {
          return +value > 0;
        }
        return true;
      },
      {
        message: "Number must be greater than 0",
      },
    ),
  startDate: z.string(),
  endDate: z.string().nullable(),
});

const QuantityRangeSchema = BaseSchema.extend({
  baseOn: z.literal("QUANTITY_RANGE"),
  rateRanges: z.array(RateRangeItemWithoutUnit),
});

const AmountRangeSchema = BaseSchema.extend({
  baseOn: z.literal("AMOUNT_RANGE"),
  rateRanges: z.array(RateRangeItemWithoutUnit),
});

const WeightRangeSchema = BaseSchema.extend({
  baseOn: z.literal("WEIGHT_RANGE"),
  rateRanges: z.array(RateRangeItemWithUnit),
});

const createSchema = (existingShippingRules: any[] = []) => {
  return z
    .discriminatedUnion("baseOn", [
      QuantityRangeSchema,
      AmountRangeSchema,
      WeightRangeSchema,
    ])
    .refine(
      (data) => {
        if (data.limitAppliedInTotal) {
          return data.limitAppliedInTotalValue;
        }
        return true;
      },
      {
        message: "Can not leave blank",
        path: ["limitAppliedInTotalValue"],
      },
    )
    .refine(
      (data) => {
        if (data.limitAppliedPerCustomer) {
          return data.limitAppliedPerCustomerValue;
        }
        return true;
      },
      {
        message: "Can not leave blank",
        path: ["limitAppliedPerCustomerValue"],
      },
    )
    .refine(
      (data) => {
        if (existingShippingRules.some((rule) => rule.name === data.name)) {
          return false;
        }
        return true;
      },
      {
        message: "There is shipping rule with this name already",
        path: ["name"],
      },
    )
    .refine(
      (data) => {
        if (data.applyToCustomerType === "SPECIFIC_CUSTOMERS") {
          return (
            Array.isArray(data.applyToCustomerValue) &&
            data.applyToCustomerValue.length > 0
          );
        }
        return true;
      },
      {
        message: "Please select at least one customer",
        path: ["applyToCustomerValue"],
      },
    )
    .refine(
      (data) => {
        if (data.applyToCustomerType === "CUSTOMER_HAS_TAGS") {
          return (
            Array.isArray(data.applyToCustomerValue) &&
            data.applyToCustomerValue.length > 0
          );
        }
        return true;
      },
      {
        message: "Please select at least one customer tag",
        path: ["applyToCustomerValue"],
      },
    )
    .superRefine((data, ctx) => {
      if (
        existingShippingRules.some((rule) => rule.priority === data.priority)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `There is ${
            existingShippingRules.find(
              (rule) => rule.priority === data.priority,
            )?.name
          } at priority number ${data.priority}, please change priority number`,
          path: ["priority"],
        });
      }
    })
    .superRefine((data, ctx) => {
      const { rateRanges } = data;

      for (let i = 0; i < rateRanges.length; i++) {
        for (let j = i + 1; j < rateRanges.length; j++) {
          if (isOverlap(rateRanges[i], rateRanges[j])) {
            // ctx.addIssue({
            //   code: z.ZodIssueCode.custom,
            //   message: `Range #${i + 1} overlaps with range #${j + 1}`,
            //   path: ["rateRanges", i, "from"],
            // });
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: `Range #${j + 1} overlaps with range #${i + 1}`,
              path: ["rateRanges", j, "from"],
            });
          }
        }
      }
    });
  // .superRefine((data, ctx) => {
  //   const { rateRanges } = data;

  //   for (let i = 1; i < rateRanges.length; i++) {
  //     const prev = rateRanges[i - 1];
  //     const curr = rateRanges[i];

  //     if (prev.to === 0) {
  //       ctx.addIssue({
  //         code: z.ZodIssueCode.custom,
  //         message: "Condition ranges cannot overlap with unlimited range",
  //         path: ["rateRanges", i, "from"],
  //       });
  //     } else if (curr.from <= prev.to) {
  //       ctx.addIssue({
  //         code: z.ZodIssueCode.custom,
  //         // message: `"From" at tier ${i + 1} must be greater than "To" at tier ${i}`,
  //         message: "Condition ranges cannot overlap",
  //         path: ["rateRanges", i, "from"],
  //       });
  //     }
  //   }
  // });
};

function isOverlap(a: RateRangeItem, b: RateRangeItem) {
  const aTo = a.to === 0 ? Infinity : a.to;
  const bTo = b.to === 0 ? Infinity : b.to;

  return a.from <= bTo && b.from <= aTo;
}

const schema = createSchema([]);
export type ShippingRuleSchema = z.infer<typeof schema>;

const getGraphqlData = async (graphql: any) => {
  const response = await graphql(`
    query shopInfo {
      shop {
        currencyCode
        timezoneAbbreviation
        ianaTimezone
      }
    }
  `);

  const data = await response.json();

  return data;
};

export async function loader({ request, params }: LoaderFunctionArgs) {
  const { admin, session } = await authenticate.admin(request);
  const id = params.id;
  const url = new URL(request.url);
  const searchParams = url.searchParams;
  const isDuplicate = searchParams.get("duplicate") === "true";

  const [graphqlData, shippingRule, allShippingRules] = await Promise.all([
    getGraphqlData(admin.graphql),
    id && id !== "new"
      ? getShippingRule(+id, session.shop)
      : Promise.resolve(null),
    getAllShippingRules(session.shop),
  ]);

  if (isDuplicate && shippingRule) {
    shippingRule.name = `${shippingRule.name} (Copy)`;
  }

  return {
    graphqlData,
    currentDate: new Date().toISOString(),
    shippingRule,
    allShippingRules,
    isDuplicate,
  };
}

export async function action({ request }: ActionFunctionArgs) {
  const { session, admin } = await authenticate.admin(request);

  const formData = await request.formData();
  const action = formData.get("action");
  const data = formData.get("data");
  const id = formData.get("id");
  const response: any = {};

  if (action === "create") {
    const shippingRuleData = JSON.parse(data as string);
    const shippingRule = await createShippingRule(
      session.shop,
      shippingRuleData,
    );

    response.success = true;
    response.message = "Shipping rule created successfully";
    response.shippingRule = shippingRule;
    response.action = "create";
  }

  if (action === "update" && id) {
    const shippingRuleData = JSON.parse(data as string);
    const shippingRule = await updateShippingRule(
      +id as number,
      session.shop,
      shippingRuleData,
    );

    response.success = true;
    response.message = "Shipping rule updated successfully";
    response.shippingRule = shippingRule;
  }

  if (action === "activate" && id) {
    const shippingRule = await activateShippingRule(
      +id as number,
      session.shop,
    );

    response.success = true;
    response.message = "Shipping rule activated successfully";
    response.shippingRule = shippingRule;
  }

  if (action === "deactivate" && id) {
    const shippingRule = await deactivateShippingRule(
      +id as number,
      session.shop,
    );

    response.success = true;
    response.message = "Shipping rule deactivated successfully";
    response.shippingRule = shippingRule;
  }

  const shippingRules = await getAllShippingRules(session.shop);

  await upsertAppMetafields({
    graphql: admin.graphql,
    key: "shipping-rules",
    value: JSON.stringify(shippingRules),
    type: "json",
  });

  return json(response, {
    status: response.success ? 200 : 400,
  });
}

export const meta: MetaFunction = () => {
  return [{ title: "Shipping-rule-detail" }];
};
export default function SetUpShippingRule() {
  const navigate = useNavigate();
  const navigation = useNavigation();
  const loaderData = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();

  const submit = useSubmit();

  // Get existing priorities for validation
  const existingShippingRules = loaderData.allShippingRules
    .filter((rule) => {
      if (loaderData.isDuplicate) {
        return true;
      }
      return rule.id !== loaderData.shippingRule?.id;
    })
    .map((rule) => rule) as any;

  const schema = createSchema(existingShippingRules);
  const resolver = zodResolver(schema);

  const scrollRefs = {
    name: useRef<HTMLDivElement>(null),
    priority: useRef<HTMLDivElement>(null),
    applyToCustomerValue: useRef<HTMLDivElement>(null),
    limitAppliedInTotalValue: useRef<HTMLDivElement>(null),
    limitAppliedPerCustomerValue: useRef<HTMLDivElement>(null),
    rateRanges: useRef<HTMLDivElement>(null),
  };

  const methods = useForm<ShippingRuleSchema>({
    resolver,
    defaultValues:
      (loaderData.shippingRule as unknown as ShippingRuleSchema | null) || {
        name: "",
        applyToCustomerType: "ALL_CUSTOMERS",
        applyToCustomerValue: [],
        limitAppliedInTotal: false,
        limitAppliedPerCustomer: false,
        baseOn: "QUANTITY_RANGE",
        rateRanges: [
          {
            from: 1,
            to: 0,
            rateCalculation: "PERCENTAGE",
            value: 0,
            unit: "kg",
          } as RateRangeItem,
        ],
        startDate: loaderData.currentDate,
        endDate: null,
      },
  });

  const onSubmit = (data: ShippingRuleSchema) => {
    const formData = new FormData();
    formData.append(
      "action",
      loaderData.shippingRule && !loaderData.isDuplicate ? "update" : "create",
    );
    formData.append("id", loaderData.shippingRule?.id.toString() || "");
    formData.append("data", JSON.stringify(data));
    submit(formData, {
      method: "post",
    });
  };

  const onError = (errors: FieldErrors<ShippingRuleSchema>) => {
    const firstError = Object.keys(errors)[0] as keyof ShippingRuleSchema;
    const targetRef = scrollRefs[firstError as keyof typeof scrollRefs];
    if (targetRef?.current) {
      targetRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const handleActivate = () => {
    const formData = new FormData();
    formData.append("action", "activate");
    formData.append("id", loaderData.shippingRule?.id.toString() || "");
    submit(formData, {
      method: "post",
    });
  };
  const handleDeactivate = () => {
    const formData = new FormData();
    formData.append("action", "deactivate");
    formData.append("id", loaderData.shippingRule?.id.toString() || "");
    submit(formData, {
      method: "post",
    });
  };

  useEffect(() => {
    if (
      actionData?.success &&
      "shippingRule" in actionData &&
      "action" in actionData &&
      actionData.action === "create"
    ) {
      navigate(`/app/shipping-rules/${actionData.shippingRule.id}`);
    }

    if (actionData?.success && "shippingRule" in actionData) {
      methods.reset(actionData.shippingRule as unknown as ShippingRuleSchema);
    }
  }, [actionData, navigate, methods]);

  return (
    <Page
      title="Setup shipping rule"
      titleMetadata={
        loaderData.shippingRule && !loaderData.isDuplicate
          ? renderStatus(
              loaderData.shippingRule.startDate,
              loaderData.shippingRule.endDate,
            )
          : null
      }
      backAction={{
        content: "Shipping rules",
        onAction: async () => {
          await shopify.saveBar.leaveConfirmation();
          navigate("/app/shipping-rules");
        },
      }}
      secondaryActions={
        loaderData.shippingRule && !loaderData.isDuplicate
          ? renderPageAction(
              loaderData.shippingRule?.startDate || "",
              loaderData.shippingRule?.endDate || null,
              handleActivate,
              handleDeactivate,
              navigation.state !== "idle" &&
                (navigation.formData?.get("action") === "activate" ||
                  navigation.formData?.get("action") === "deactivate"),
            )
          : undefined
      }
    >
      <FormProvider {...methods}>
        <SaveBar
          open={methods.formState.isDirty || loaderData.isDuplicate}
          id={SAVE_BAR_ID}
        >
          <button
            variant="primary"
            onClick={methods.handleSubmit(onSubmit, onError)}
            loading={
              navigation.state !== "idle" &&
              (navigation.formData?.get("action") === "create" ||
                navigation.formData?.get("action") === "update")
                ? "true"
                : undefined
            }
          ></button>
          <button
            onClick={() => {
              if (loaderData.isDuplicate) {
                navigate("/app/shipping-rules");
              } else {
                methods.reset();
              }
            }}
            disabled={navigation.state !== "idle"}
          ></button>
        </SaveBar>
        <Box paddingBlockEnd="400">
          <Layout>
            <Layout.Section>
              <BlockStack gap="400">
                <GeneralSettings
                  nameRef={scrollRefs.name}
                  priorityRef={scrollRefs.priority}
                />

                <ApplyCustomerShippingRule
                  applyToCustomerValueRef={scrollRefs.applyToCustomerValue}
                />

                <UsageLimits
                  limitAppliedInTotalValueRef={
                    scrollRefs.limitAppliedInTotalValue
                  }
                  limitAppliedPerCustomerValueRef={
                    scrollRefs.limitAppliedPerCustomerValue
                  }
                />

                <ShippingConditions rateRangesRef={scrollRefs.rateRanges} />

                <DiscountProvider
                  locale="en-US"
                  ianaTimezone={
                    loaderData.graphqlData?.data?.shop?.ianaTimezone
                  }
                >
                  <ActiveDatesCard
                    startDate={{
                      value: methods.watch("startDate", loaderData.currentDate),
                      onChange: (value) => {
                        methods.setValue("startDate", value, {
                          shouldDirty: true,
                        });
                      },
                    }}
                    endDate={{
                      value: methods.watch("endDate", null),
                      onChange(value) {
                        methods.setValue("endDate", value, {
                          shouldDirty: true,
                        });
                      },
                    }}
                    timezoneAbbreviation={
                      loaderData.graphqlData?.data?.shop?.timezoneAbbreviation
                    }
                  />
                </DiscountProvider>
              </BlockStack>
            </Layout.Section>
          </Layout>
        </Box>
      </FormProvider>
    </Page>
  );
}

const renderStatus = (startDate: string, endDate: string | null) => {
  const status = getStatus(startDate, endDate);

  switch (status) {
    case "Scheduled":
      return <Badge tone="attention">Scheduled</Badge>;
    case "Deactivated":
      return <Badge tone="new">Deactivated</Badge>;
    case "Activated":
      return <Badge tone="success">Activated</Badge>;
    default:
      return <Badge tone="success">Activated</Badge>;
  }
};

const renderPageAction = (
  startDate: string,
  endDate: string | null,
  onActivate: () => void,
  onDeactivate: () => void,
  isLoading: boolean,
) => {
  const status = getStatus(startDate, endDate);

  switch (status) {
    case "Scheduled":
      return (
        <Button variant="secondary" loading={isLoading} onClick={onActivate}>
          Active
        </Button>
      );
    case "Deactivated":
      return (
        <Button variant="secondary" loading={isLoading} onClick={onActivate}>
          Activate
        </Button>
      );
    case "Activated":
      return (
        <Button variant="secondary" loading={isLoading} onClick={onDeactivate}>
          Deactivate
        </Button>
      );
  }
};

// Function để xác định status của shipping rule
const getStatus = (startDate: string, endDate: string | null) => {
  const currentDate = new Date();
  const startDateDate = new Date(startDate);
  const endDateDate =
    endDate && endDate.trim() !== "" ? new Date(endDate) : null;

  // If startDate is in the future -> Scheduled
  if (startDate && startDateDate > currentDate) {
    return "Scheduled";
  }

  // If there is endDate and endDate <= currentDate -> Deactivated
  if (endDateDate && endDateDate <= currentDate) {
    return "Deactivated";
  }

  // If startDate <= currentDate and (no endDate or endDate > currentDate) -> Activated
  if (
    startDateDate <= currentDate &&
    (!endDateDate || endDateDate > currentDate)
  ) {
    return "Activated";
  }

  return "Activated";
};
