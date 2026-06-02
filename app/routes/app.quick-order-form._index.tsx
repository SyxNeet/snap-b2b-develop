import {
  type ActionFunctionArgs,
  json,
  type LoaderFunctionArgs,
  type MetaFunction,
} from "@remix-run/node";
import {
  useActionData,
  useFetcher,
  useLoaderData,
  useNavigation,
  useSubmit,
} from "@remix-run/react";
import { SaveBar } from "@shopify/app-bridge-react";
import {
  Banner,
  Bleed,
  BlockStack,
  Box,
  Button,
  Card,
  Checkbox,
  ChoiceList,
  Collapsible,
  Divider,
  Grid,
  Icon,
  IndexTable,
  InlineError,
  InlineGrid,
  InlineStack,
  Link,
  Page,
  RangeSlider,
  Tag,
  Text,
  TextField,
  Tooltip,
  useBreakpoints,
  useIndexResourceState,
  IndexTableSelectionType,
  Modal,
} from "@shopify/polaris";
import { InfoIcon, PlusIcon } from "@shopify/polaris-icons";
import {
  type Field,
  notEmptyString,
  useDynamicList,
  useField,
  useForm,
} from "@shopify/react-form";
import isEqual from "fast-deep-equal";
import { useEffect, useRef, useState } from "react";
import { ColorPicker } from "~/components/common/ColorPicker";
import { Switch } from "~/components/common/Switch";
import Condition from "~/components/QuickOrderForm/Condition";
import { CustomerSegment } from "~/components/QuickOrderForm/CustomerSegment";
import WarningBanner from "~/components/QuickOrderForm/WarningBanner";
import { buildB2bOnlyCatalog } from "~/services/b2b-only-catalog.server";
import { getB2BPricingSettings } from "~/services/b2b-pricing.server";
import prisma from "~/services/db.server";
import {
  normalizeApplyProductValueForPageMetafield,
  saveQofCatalogMetafield,
} from "~/services/quick-order-form.server";
import {
  updatePageMetafield,
  upsertPage,
} from "~/services/registration.server";
import { upsertAppMetafieldsV2 } from "~/services/shopify-metafields.server";
import { authenticate } from "~/services/shopify.server";
import { upsertB2bTemplate } from "~/services/theme.server";
import { SAVE_BAR_ID } from "~/utils/constants";
import { encodePreview, formatMoney, serializeError } from "~/utils/helper";
import type { Admin } from "~/utils/interface";
import type {
  QuickOrderForm,
  ResolvedB2bCatalog,
} from "~/utils/interfaces/quick-order-form";
const getGraphqlData = async (admin: Admin) => {
  const response = await admin.graphql(`
    query shopInfo {
      shop {
        currencyCode
        currencyFormats {
          moneyFormat
        }
      }
    }
  `);
  const data = await response.json();
  return data.data;
};
export const meta: MetaFunction = () => {
  return [{ title: "Quick-order-form" }];
};
export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const { shop } = session;
  const { searchParams } = new URL(request.url);
  const action = searchParams.get("action");
  if (action === "getPageHandle") {
    const pageId: any = searchParams.get("pageId");
    try {
      const page = await admin.rest.resources.Page.find({
        session: session,
        id: +pageId,
      });
      return { success: true, handle: page?.handle };
    } catch (error) {
      console.error(error);
      return {
        success: false,
        error: error instanceof Error ? error.message : JSON.stringify(error),
      };
    }
  }
  const b2bPricingPromise = getB2BPricingSettings(shop, true);
  const quickOrderFormPromise = prisma.quickOrderForm.findFirst({
    where: { shop },
  });
  const merchantPromise = prisma.merchant.findUnique({
    where: {
      shop,
    },
  });
  const graphqlDataPromise = getGraphqlData(admin);

  let [b2bPricing, quickOrderForm, merchant, graphqlData] = await Promise.all([
    b2bPricingPromise,
    quickOrderFormPromise,
    merchantPromise,
    graphqlDataPromise,
  ]);

  b2bPricing = (b2bPricing ?? []).filter(
    (item: any) => item.settingB2BPricingType === "B2B_PRICE",
  );

  if (!quickOrderForm) {
    quickOrderForm = {
      id: -1,
      shop,
      status: true,
      title: "",
      applyProductType: "ALL_PRODUCTS",
      applyProductValue: [],
      selectedProductCustom: [],
      selectPricingRule: [],
      productsPerPage: 20,
      displayedElements: [
        "productImage",
        "stock",
        "price",
        "sku",
        "checkoutBtn",
      ],
      configCheckoutBtn: {
        buttonText: "Checkout",
        buttonRadius: 0,
        buttonColor: "#303030",
        textColor: "#FFFFFF",
      },
      configAddToCartBtn: {
        buttonText: "Add to cart",
        buttonRadius: 0,
        buttonColor: "#FFFFFF",
        textColor: "#303030",
      },
      configChooseVariantBtn: {
        buttonText: "Choose variant",
        buttonRadius: 0,
        buttonColor: "#FFFFFF",
        textColor: "#303030",
        isVariantSelectorInline: false,
      },
      translations: [
        {
          language: "default",
          addToCart: "Add to cart",
          checkout: "Checkout",
          chooseVariant: "Choose variant",
          confirm: "Confirm",
          outOfStock: "Out of stock",
          countItemSelected: "item(s) selected",
        },
      ],
    } as any;
  }

  return json({ b2bPricing, form: quickOrderForm, merchant, graphqlData });
};

export const action = async ({ request, params }: ActionFunctionArgs) => {
  try {
    const { session, admin } = await authenticate.admin(request);
    const { shop } = session;
    const { data } = await request.json();

    await upsertB2bTemplate(admin, session);

    const {
      isSetQuantityLimit,
      maxQuantity,
      minQuantity,
      quantityIncrement,
      setQuantityLimit,
      minValidationMessage,
      maxValidationMessage,
      applyToSegmentList,
      blockingTemplate,
      isSetOrderValueLimit,
      maxOrderValue,
      minOrderValue,
      maxOrderValueValidationMessage,
      minOrderValueValidationMessage,

      ...otherDataFields
    } = data;

    const form = await prisma.quickOrderForm.upsert({
      where: {
        shop,
      },
      create: {
        shop,
        quantityRule: {
          isSetQuantityLimit,
          maxQuantity,
          minQuantity,
          quantityIncrement,
          setQuantityLimit,
        },
        orderValueRule: {
          isSetOrderValueLimit,
          maxOrderValue,
          minOrderValue,
          maxOrderValueValidationMessage,
          minOrderValueValidationMessage,
        },
        applyToSegments: {
          applyToSegmentList,
          blockingTemplate,
        },
        ...otherDataFields,
      },
      update: {
        ...otherDataFields,
        applyToSegments: {
          applyToSegmentList,
          blockingTemplate,
        },
        quantityRule: {
          isSetQuantityLimit,
          maxQuantity,
          minQuantity,
          quantityIncrement,
          setQuantityLimit,
          minValidationMessage,
          maxValidationMessage,
        },
        orderValueRule: {
          isSetOrderValueLimit,
          maxOrderValue,
          minOrderValue,
          maxOrderValueValidationMessage,
          minOrderValueValidationMessage,
        },
      },
    });

    let pageId = 0;

    let existingPage;

    try {
      existingPage = await admin.rest.resources.Page.find({
        session: session,
        id: form.pageId ?? "1",
      });
    } catch (error) {
      console.error("Fail to get existing page", JSON.stringify(error));
    }

    if (!form.pageId || !existingPage) {
      let handle = "quick-order-form";

      let i = 1;
      let attempt = 0;

      while (attempt < 10) {
        try {
          pageId = await upsertPage({
            admin,
            session,
            handle,
            title: "SnapB2B - Quick order form",
            templateSuffix: "snap-b2b",
            bodyHtml: '<div id="sb2b-page-content"></div',
          });
          break;
        } catch (error) {
          handle = "quick-order-form-" + i;
          i++;
          attempt++;
        }
      }

      await prisma.quickOrderForm.update({
        where: { id: form.id },
        data: { pageId: pageId.toString() },
      });
    } else {
      pageId = +form.pageId;
    }

    const applyProductType = data.applyProductType as string;
    const selectPricingRule = data.selectPricingRule ?? [];

    const emptyCatalog = (): ResolvedB2bCatalog => ({
      hasAllProducts: false,
      productIds: [],
      qofCatalogUpdatedAt: new Date().toISOString(),
    });

    let normalizedSelectPricingRule: Record<string, unknown>[] = [];
    let catalog = emptyCatalog();

    if (applyProductType === "ONLY_B2B_PRICING") {
      const selectedIds = Array.isArray(selectPricingRule)
        ? selectPricingRule
            .map((r: { id: number }) => r.id)
            .filter((id: number) => id != null && Number.isFinite(Number(id)))
            .map((id: number) => Number(id))
        : [];

      if (selectedIds.length > 0) {
        const now = new Date();
        // Persist only date-active campaigns (startDate/endDate window) for ONLY_B2B_PRICING.
        const activeRows = await prisma.settingB2BPricing.findMany({
          where: {
            shop,
            id: { in: selectedIds },
            settingB2BPricingType: "B2B_PRICE",
            AND: [
              { OR: [{ startDate: null }, { startDate: { lte: now } }] },
              { OR: [{ endDate: null }, { endDate: { gt: now } }] },
            ],
          },
          orderBy: { priority: "asc" },
        });

        normalizedSelectPricingRule = activeRows.map((row) => ({
          id: row.id,
          name: row.name,
          settingB2BPricingType: row.settingB2BPricingType,
          priority: row.priority,
          applyProductType: row.applyProductType,
          applyProductValue: row.applyProductValue,
          b2bPricingType: row.b2bPricingType,
          startDate: row.startDate,
          endDate: row.endDate,
        }));

        catalog = await buildB2bOnlyCatalog(
          shop,
          activeRows.map((row) => row.id),
          admin.graphql,
        );
      }
    }

    await Promise.all([
      prisma.quickOrderForm.update({
        where: { id: form.id },
        data: { selectPricingRule: normalizedSelectPricingRule as any },
      }),
      updatePageMetafield(admin, "gid://shopify/Page/" + pageId, {
        type: "quick-order-form",
        form: {
          ...data,
          selectPricingRule: normalizedSelectPricingRule,
          applyProductValue: normalizeApplyProductValueForPageMetafield(
            data.applyProductValue,
          ),
          qofCatalogUpdatedAt: catalog.qofCatalogUpdatedAt,
          updatedAt: new Date().toISOString(),
          id: form.id,
        },
      }),
      upsertAppMetafieldsV2({
        graphql: admin.graphql,
        metafields: [
          {
            key: "quickOrderFormId",
            namespace: "setting",
            type: "json",
            value: JSON.stringify(form.id),
          },
        ],
      }),
      saveQofCatalogMetafield(admin.graphql, catalog),
    ]);

    return json({ success: true, msg: "Setting saved" });
  } catch (error) {
    console.error(error);
    return json(
      {
        success: false,
        msg: "Something went wrong",
        error: await serializeError(error),
      },
      {
        status: 500,
      },
    );
  }
};
function filterActiveB2bPricing(list: any[]) {
  if (!list?.length) return [];
  const now = new Date();
  return list.filter((item: any) => {
    const end = item.endDate ? new Date(item.endDate) : null;
    const start = item.startDate ? new Date(item.startDate) : null;
    if (end && end < now) return false;
    if (start && start > now) return false;
    return true;
  });
}

export default function Index() {
  const { b2bPricing, form, merchant, graphqlData } = useLoaderData() as any;
  const activeB2bPricing = filterActiveB2bPricing(b2bPricing ?? []);
  const actionData = useActionData<typeof action>();
  const submit = useSubmit();
  const navigation = useNavigation();
  const fetcher = useFetcher();
  const {
    fields,
    dirty,
    submit: submitForm,
    reset,
  } = useForm({
    fields: {
      status: useField<QuickOrderForm["status"]>(form.status),
      title: useField<QuickOrderForm["title"]>({
        value: form.title,
        validates: [notEmptyString("Cannot leave blank")],
      }),
      applyProductType: useField<QuickOrderForm["applyProductType"]>(
        form.applyProductType,
      ),
      applyProductValue: useField<QuickOrderForm["applyProductValue"]>({
        value: form.applyProductValue,
        validates: (value) => {
          if (!value || value.length === 0)
            switch (applyProductTypeRef.current) {
              case "SPECIFIC_COLLECTIONS":
                return "Please select at least one collection";

              case "SPECIFIC_PRODUCTS":
                return "Please select at least one product";
            }
        },
        dirtyStateComparator: (defaultVal, newVal) =>
          !isEqual(defaultVal, newVal),
      }),
      selectedProductCustom: useField<QuickOrderForm["selectedProductCustom"]>({
        value: (form.selectedProductCustom ??
          []) as QuickOrderForm["selectedProductCustom"],
        validates: [],
        dirtyStateComparator: (defaultVal, newVal) =>
          !isEqual(defaultVal, newVal),
      }),
      selectPricingRule: useField<QuickOrderForm["selectPricingRule"]>({
        value: (form.selectPricingRule ??
          []) as QuickOrderForm["selectPricingRule"],
        validates: [
          (value) => {
            if (
              applyProductType.value == "ONLY_B2B_PRICING" &&
              value.length === 0
            ) {
              return "Please select at least one pricing rule";
            }
          },
        ],
      }),
      productsPerPage: useField<QuickOrderForm["productsPerPage"]>(
        form.productsPerPage,
      ),
      displayedElements: useField<QuickOrderForm["displayedElements"]>(
        form.displayedElements,
      ),
      configCheckoutBtn: useField<QuickOrderForm["configCheckoutBtn"]>(
        form.configCheckoutBtn,
      ),

      configAddToCartBtn: useField<QuickOrderForm["configAddToCartBtn"]>(
        form.configAddToCartBtn,
      ),
      configChooseVariantBtn: useField<
        QuickOrderForm["configChooseVariantBtn"]
      >(form.configChooseVariantBtn),
      // Quantity rule
      isSetQuantityLimit: useField<QuickOrderForm["isSetQuantityLimit"]>(
        form?.quantityRule?.isSetQuantityLimit ?? false,
      ),
      setQuantityLimit: useField<QuickOrderForm["setQuantityLimit"]>(
        form?.quantityRule?.setQuantityLimit ?? "by_product",
      ),
      minQuantity: useField<QuickOrderForm["minQuantity"]>({
        value: form?.quantityRule?.minQuantity ?? 1,
        validates: [
          (value) => {
            if (Number(value) < 1 && fields.isSetQuantityLimit.value) {
              return "Min quantity must be greater than 0";
            }
          },
        ],
      }),
      maxQuantity: useField<QuickOrderForm["maxQuantity"]>(
        form?.quantityRule?.maxQuantity ?? 0,
      ),
      quantityIncrement: useField<QuickOrderForm["quantityIncrement"]>(
        form?.quantityRule?.quantityIncrement ?? 1,
      ),
      minValidationMessage: useField<QuickOrderForm["minValidationMessage"]>(
        form?.quantityRule?.minValidationMessage ??
          "You need to buy at least {min_quantity}",
      ),
      maxValidationMessage: useField<QuickOrderForm["maxValidationMessage"]>(
        form?.quantityRule?.maxValidationMessage ??
          "You can only buy up to {max_quantity}",
      ),
      isSetOrderValueLimit: useField<QuickOrderForm["isSetOrderValueLimit"]>(
        form?.orderValueRule?.isSetOrderValueLimit ?? false,
      ),
      minOrderValue: useField<QuickOrderForm["minOrderValue"]>(
        form?.orderValueRule?.minOrderValue ?? 0,
      ),
      maxOrderValue: useField<QuickOrderForm["maxOrderValue"]>(
        form?.orderValueRule?.maxOrderValue ?? 0,
      ),
      minOrderValueValidationMessage: useField<
        QuickOrderForm["minOrderValueValidationMessage"]
      >(
        form?.orderValueRule?.minOrderValueValidationMessage ??
          "You need to spend at least {min_amount}",
      ),
      maxOrderValueValidationMessage: useField<
        QuickOrderForm["maxOrderValueValidationMessage"]
      >(
        form?.orderValueRule?.maxOrderValueValidationMessage ??
          "You can only spend up to {max_amount}",
      ),

      applyToSegmentList: useField<QuickOrderForm["applyToSegmentList"]>(
        form?.applyToSegments?.applyToSegmentList ?? [],
      ),
      blockingTemplate: useField<QuickOrderForm["blockingTemplate"]>({
        titleText: form?.applyToSegments?.blockingTemplate?.titleText?.includes(
          "<p>",
        )
          ? form.applyToSegments.blockingTemplate.titleText
          : `<p><strong>${form?.applyToSegments?.blockingTemplate?.titleText ?? "We are sorry...!"}</strong></p>`,
        titleTextColor:
          form?.applyToSegments?.blockingTemplate?.titleTextColor ?? "#000000",
        descriptionText:
          form?.applyToSegments?.blockingTemplate?.descriptionText?.includes(
            "<p>",
          )
            ? form.applyToSegments.blockingTemplate.descriptionText
            : `<p>${form?.applyToSegments?.blockingTemplate?.descriptionText ?? "The page you are trying to access has restricted access"}</p>`,
        descriptionTextColor:
          form?.applyToSegments?.blockingTemplate?.descriptionTextColor ??
          "#616161",
        backgroundColor:
          form?.applyToSegments?.blockingTemplate?.backgroundColor ?? "#FFFFFF",
        backgroundImageUrl:
          form?.applyToSegments?.blockingTemplate?.backgroundImageUrl ?? "",
        logoUrl:
          form?.applyToSegments?.blockingTemplate?.logoUrl ??
          "https://cdn.shopify.com/s/files/1/0584/0954/9901/files/lock-icon.svg?v=1739268249",
        backgroundType:
          form?.applyToSegments?.blockingTemplate?.backgroundType ?? "color",
      }),
    },
    dynamicLists: {
      translations: useDynamicList(form.translations, () => []),
    },
    onSubmit: async (data: any) => {
      const formErrors = validateForm(data);

      if (formErrors) {
        return formErrors;
      }

      submit(
        {
          data,
        },
        {
          method: "POST",
          encType: "application/json",
        },
      );

      return { status: "success" };
    },
  });

  const {
    status,
    title,
    applyProductType,
    applyProductValue,
    productsPerPage,
    displayedElements,
    configAddToCartBtn,
    configCheckoutBtn,
    configChooseVariantBtn,
    applyToSegmentList,
    blockingTemplate,
    selectPricingRule,
    selectedProductCustom,
  } = fields;
  const applyProductTypeRef = useRef(applyProductType.value);
  const multipleChoiceSettingTable: {
    label: string;
    value: QuickOrderForm["displayedElements"][number];
  }[] = [
    { label: "Product image", value: "productImage" },
    { label: "Stock", value: "stock" },
    { label: "Selling price", value: "price" },
    {
      label: (
        <InlineStack gap="100">
          <Text as="span">Original price</Text>
          <Tooltip
            content="Original price will show retail price if you set up B2B pricing or show Compare-at-price"
            width="wide"
          >
            <Icon source={InfoIcon} tone="base" />
          </Tooltip>
        </InlineStack>
      ) as any,
      value: "originalPrice",
    },
    { label: "SKU", value: "sku" },
    { label: "Checkout button", value: "checkoutBtn" },
  ];
  const [showModalB2BPricing, setShowModalB2BPricing] = useState(false);
  const { smUp } = useBreakpoints();

  const {
    selectedResources: selectedPricingRows,
    allResourcesSelected,
    handleSelectionChange: handlePricingSelectionChange,
    clearSelection: clearPricingSelection,
  } = useIndexResourceState(activeB2bPricing, {
    resourceIDResolver: (item: { id: string | number }) => String(item.id),
  });

  const handlePickResource = async () => {
    const selected = await shopify.resourcePicker({
      action: "select",
      type:
        applyProductType.value === "SPECIFIC_PRODUCTS"
          ? "product"
          : "collection",
      selectionIds: applyProductValue.value?.map(({ id }: any) => ({
        id,
      })),
      multiple: true,
      filter: {
        variants: false,
        draft: false,
        archived: false,
      },
    });

    if (selected !== undefined) {
      const newValue = selected.map(({ id, title, images }: any) => {
        return {
          id,
          title,
          image: images?.[0]?.originalSrc || "",
        };
      });

      applyProductValue.onChange(newValue);
    }
  };
  useEffect(() => {
    if (actionData) {
      const { msg, success } = actionData;
      shopify.toast.show(msg, { isError: !success });
    }
  }, [actionData]);

  useEffect(() => {
    applyProductTypeRef.current = applyProductType.value;
  }, [applyProductType.value]);

  useEffect(() => {
    if (form?.pageId)
      fetcher.submit(
        { action: "getPageHandle", pageId: form.pageId },
        { method: "GET" },
      );
  }, [form?.pageId]); // eslint-disable-line

  useEffect(() => {
    if (!showModalB2BPricing) return;
    clearPricingSelection();
    const savedIds =
      selectPricingRule.value?.map((item: any) => String(item.id)) ?? [];
    if (savedIds.length > 0) {
      const timer = setTimeout(() => {
        savedIds.forEach((id) => {
          if (activeB2bPricing.some((p: any) => String(p.id) === id)) {
            handlePricingSelectionChange(
              IndexTableSelectionType.Single,
              true,
              id,
            );
          }
        });
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [showModalB2BPricing]); // eslint-disable-line

  // const selectedTranslation: any = translations.fields[0];

  const [openWarningBanner, setOpenWarningBanner] = useState(false);
  useEffect(() => {
    if (
      sessionStorage.getItem("quick-order-form-warning-banner") !== "false" &&
      form?.id > 0
    )
      setOpenWarningBanner(true);
  }, [form.id]); // eslint-disable-line

  const validateForm = (
    data: QuickOrderForm,
  ):
    | {
        status: "fail";
        errors: {
          field: string[];
          message: string;
        }[];
      }
    | undefined => {
    const errors = [];
    if (
      data.isSetQuantityLimit &&
      data.maxQuantity > 0 &&
      data.maxQuantity < data.minQuantity
    ) {
      errors.push({
        field: ["maxQuantity"],
        message: `Max quantity can not be under ${data.minQuantity}`,
      });
    }

    if (!data.maxValidationMessage) {
      errors.push({
        field: ["maxValidationMessage"],
        message: `This field is required`,
      });
    }

    if (!data.minValidationMessage) {
      errors.push({
        field: ["minValidationMessage"],
        message: `This field is required`,
      });
    }
    if (
      data.isSetOrderValueLimit &&
      data.maxOrderValue > 0 &&
      data.maxOrderValue < data.minOrderValue
    ) {
      errors.push({
        field: ["maxOrderValue"],
        message: `Max amount can not be less than ${formatMoney(data.minOrderValue, graphqlData.shop.currencyFormats.moneyFormat, false)}`,
      });
    }

    // Validate custom product quantity limits
    const customProducts = (data.selectedProductCustom || []) as any[];
    const hasInvalidCustomProduct = customProducts.some((product) => {
      const minQ = Number(product.minQuantity ?? 0);
      const maxQ = Number(product.maxQuantity ?? 0);
      if (maxQ === 0) return false;
      if (minQ <= 0) return false;
      return maxQ <= minQ;
    });
    if (hasInvalidCustomProduct) {
      errors.push({
        field: ["selectedProductCustom"],
        message: `"Max quantity" must be greater than "Min quantity"`,
      });
    }

    if (errors.length > 0) {
      return {
        status: "fail",
        errors: errors,
      };
    }
  };
  const handleSavePricingSelection = () => {
    const selectedPricing = activeB2bPricing
      .filter((item: any) => selectedPricingRows.includes(item.id.toString()))
      .map((item: any) => ({
        id: item.id,
        name: item.name,
        settingB2BPricingType: item.settingB2BPricingType,
        priority: item.priority,
        applyProductType: item.applyProductType,
        applyProductValue: item.applyProductValue,
        startDate: item.startDate,
        endDate: item.endDate,
      }));

    selectPricingRule.onChange(selectedPricing);
    setShowModalB2BPricing(false);
  };

  return (
    <Page
      title="Set up Quick order form"
      primaryAction={
        dirty || form.id < 0 ? undefined : (
          <Button
            disabled={fetcher.state !== "idle"}
            variant="secondary"
            onClick={() => {
              const pageHandle = (fetcher.data as any)?.handle;
              if (pageHandle)
                window.open(
                  `https://${shopify.config.shop}/pages/${pageHandle}/${encodePreview(
                    {
                      isAdmin: true,
                      expireTime: new Date(
                        Date.now() + 5 * 60 * 1000,
                      ).toISOString(),
                    },
                  )}`,
                );
            }}
          >
            Preview
          </Button>
        )
      }
      secondaryActions={
        form.id < 0 ? undefined : (
          <a
            href="#1"
            data-beacon-article="6777523861ba173e04c2e1c2"
            className="text-blue-700 hover:underline"
          >
            Can't find form on your store?
          </a>
        )
      }
    >
      <SaveBar open={dirty && !showModalB2BPricing} id={SAVE_BAR_ID}>
        <button
          variant="primary"
          onClick={submitForm}
          loading={navigation.state !== "idle" ? "true" : undefined}
        ></button>
        <button
          onClick={() => {
            reset();
          }}
          disabled={navigation.state !== "idle"}
        ></button>
      </SaveBar>

      <Box paddingBlockEnd="600">
        <BlockStack gap={{ xs: "800", sm: "400" }}>
          <WarningBanner
            open={openWarningBanner}
            onDismiss={() => {
              setOpenWarningBanner(false);
              sessionStorage.setItem(
                "quick-order-form-warning-banner",
                "false",
              );
            }}
            message="Please re-save this form when you change to a new theme to prevent
          broken CSS on your storefront."
          />

          <InlineGrid columns={{ xs: "1fr", md: "1.5fr 5fr" }} gap="400">
            <Box
              as="section"
              paddingInlineStart={{ xs: "400", sm: "0" }}
              paddingInlineEnd={{ xs: "400", sm: "0" }}
            >
              <BlockStack gap="100">
                <Text as="h2" variant="headingMd">
                  General setting
                </Text>
                <Text as="p" variant="bodyMd" tone="subdued">
                  Form status and title showing on storefront.
                </Text>
              </BlockStack>
            </Box>

            <Card roundedAbove="xs">
              <BlockStack gap="400">
                <InlineStack
                  gap="200"
                  blockAlign="center"
                  align="space-between"
                >
                  <Text as="h3" variant="bodyMd" fontWeight="medium">
                    Status
                  </Text>
                  <Switch checked={status.value} onChange={status.onChange} />
                </InlineStack>

                <Bleed marginInline="400">
                  <Divider />
                </Bleed>
                <TextField
                  onBlur={() => {
                    title.onChange(title.value?.trim() || "");
                  }}
                  label={
                    <Text as="h3" variant="bodyMd" fontWeight="medium">
                      Page title
                    </Text>
                  }
                  value={title.value}
                  onChange={title.onChange}
                  autoComplete="off"
                  error={title.error}
                />
                <Bleed marginInline="400">
                  <Divider />
                </Bleed>
                <Banner title="">
                  <p>
                    Text content for this form can only be edited in the
                    translation page. Please go to the{" "}
                    <Link url="/app/translation">Translation settings</Link>{" "}
                    page to make updates.
                  </p>
                </Banner>
              </BlockStack>
            </Card>
          </InlineGrid>

          {smUp ? <Divider /> : null}

          <InlineGrid columns={{ xs: "1fr", md: "1.5fr 5fr" }} gap="400">
            <Box
              as="section"
              paddingInlineStart={{ xs: "400", sm: "0" }}
              paddingInlineEnd={{ xs: "400", sm: "0" }}
            >
              <BlockStack gap="100">
                <Text as="h2" variant="headingMd">
                  Select product
                </Text>
                <Text as="p" variant="bodyMd" tone="subdued">
                  Choose list of product to add to Quick order form.
                </Text>
              </BlockStack>
            </Box>

            <Card roundedAbove="xs">
              <BlockStack gap="400">
                <ChoiceList
                  title={
                    <Text as="h3" variant="bodyMd" fontWeight="medium">
                      Choose product(s) to show in Quick order form
                    </Text>
                  }
                  choices={[
                    { label: "Only B2B Pricing", value: "ONLY_B2B_PRICING" },
                    { label: "All products", value: "ALL_PRODUCTS" },
                    { label: "Specific products", value: "SPECIFIC_PRODUCTS" },
                    {
                      label: "Specific collections",
                      value: "SPECIFIC_COLLECTIONS",
                    },
                  ]}
                  selected={[applyProductType.value]}
                  onChange={(selected) => {
                    applyProductType.onChange(selected[0] as any);
                    applyProductValue.onChange([]);
                    selectedProductCustom.onChange([]);
                    selectPricingRule.onChange([]);
                    applyProductValue.setError(undefined);
                    selectPricingRule.setError(undefined);
                  }}
                />

                {(() => {
                  const type = applyProductType.value;
                  if (type !== "ALL_PRODUCTS" && type !== "ONLY_B2B_PRICING")
                    return (
                      <>
                        <Box width="fit-content">
                          <Button
                            variant="primary"
                            icon={PlusIcon}
                            onClick={handlePickResource}
                          >
                            Select
                            {applyProductType.value === "SPECIFIC_PRODUCTS"
                              ? " product"
                              : " collection"}
                          </Button>
                          {applyProductValue.error && (
                            <InlineError
                              message={applyProductValue.error}
                              fieldID=""
                            />
                          )}
                        </Box>

                        {applyProductValue.value?.length > 0 && (
                          <InlineStack gap="200">
                            {applyProductValue.value?.map((i, index) => (
                              <Tag
                                key={index}
                                onRemove={() => {
                                  const newValue = [...applyProductValue.value];
                                  newValue.splice(index, 1);
                                  applyProductValue.onChange(newValue);
                                }}
                              >
                                {i?.title}
                              </Tag>
                            ))}
                          </InlineStack>
                        )}
                      </>
                    );
                })()}
                {(() => {
                  const type = applyProductType.value;
                  if (type === "ONLY_B2B_PRICING")
                    return (
                      <>
                        <Box width="fit-content">
                          <Button
                            variant="primary"
                            icon={PlusIcon}
                            onClick={() => setShowModalB2BPricing(true)}
                          >
                            Select campaigns
                          </Button>
                          {selectPricingRule.error && (
                            <InlineError
                              message={selectPricingRule.error}
                              fieldID=""
                            />
                          )}
                        </Box>

                        {selectPricingRule.value?.length > 0 && (
                          <InlineStack gap="200">
                            {selectPricingRule.value
                              ?.filter((item) =>
                                activeB2bPricing.some(
                                  (active) => active.id === item.id,
                                ),
                              )
                              .map((item, index) => (
                                <Tag
                                  key={index}
                                  onRemove={() => {
                                    const newValue = [
                                      ...selectPricingRule.value,
                                    ];
                                    newValue.splice(index, 1);
                                    selectPricingRule.onChange(newValue);
                                  }}
                                >
                                  {item?.name}
                                </Tag>
                              ))}
                          </InlineStack>
                        )}
                      </>
                    );
                })()}
              </BlockStack>
            </Card>
          </InlineGrid>

          {smUp ? <Divider /> : null}
          <Condition
            currencyCode={graphqlData.shop.currencyCode}
            isSetQuantityLimit={fields.isSetQuantityLimit}
            maxQuantity={fields.maxQuantity}
            minQuantity={fields.minQuantity}
            quantityIncrement={fields.quantityIncrement}
            setQuantityLimit={fields.setQuantityLimit}
            minValidationMessage={fields.minValidationMessage}
            maxValidationMessage={fields.maxValidationMessage}
            isSetOrderValueLimit={fields.isSetOrderValueLimit}
            minOrderValue={fields.minOrderValue}
            maxOrderValue={fields.maxOrderValue}
            selectedProductType={fields.applyProductType}
            selectPricingRule={fields.selectPricingRule}
            products={fields.applyProductValue}
            selectedProductCustom={fields.selectedProductCustom}
            minOrderValueValidationMessage={
              fields.minOrderValueValidationMessage
            }
            maxOrderValueValidationMessage={
              fields.maxOrderValueValidationMessage
            }
          />

          {smUp ? <Divider /> : null}

          <CustomerSegment
            applyToSegmentList={applyToSegmentList}
            blockingTemplate={blockingTemplate}
            merchant={merchant}
          />

          {smUp ? <Divider /> : null}

          <InlineGrid columns={{ xs: "1fr", md: "1.5fr 5fr" }} gap="400">
            <Box
              as="section"
              paddingInlineStart={{ xs: "400", sm: "0" }}
              paddingInlineEnd={{ xs: "400", sm: "0" }}
            >
              <BlockStack gap="100">
                <Text as="h2" variant="headingMd">
                  Customize Quick order table design
                </Text>
                <Text as="p" variant="bodyMd" tone="subdued">
                  Match the table design with your store.
                </Text>
              </BlockStack>
            </Box>

            <Card roundedAbove="xs">
              <BlockStack gap="400">
                <TextField
                  label={
                    <Text as="h3" variant="bodyMd" fontWeight="medium">
                      Pagination
                    </Text>
                  }
                  type="number"
                  helpText="Number of product showing per page"
                  value={productsPerPage.value?.toString()}
                  onChange={(val: string) => {
                    const intVal = parseInt(val);
                    productsPerPage.onChange(!isNaN(intVal) ? +intVal : 0);
                  }}
                  onBlur={() => {
                    if (productsPerPage.value < 1) productsPerPage.onChange(1);
                  }}
                  autoComplete="off"
                />

                <BlockStack gap="0">
                  <Box paddingBlockEnd="100">
                    <Text as="h3" variant="bodyMd" fontWeight="medium">
                      Table settings
                    </Text>
                  </Box>

                  {multipleChoiceSettingTable.map((item, index) => (
                    <div key={index}>
                      <ChoiceList
                        allowMultiple
                        title=""
                        choices={[item]}
                        selected={displayedElements.value}
                        onChange={(val: any) => {
                          displayedElements.onChange(val?.sort());
                        }}
                      />

                      <Collapsible
                        open={displayedElements.value.includes(item.value)}
                        id="basic-collapsible"
                        transition={{
                          duration: "500ms",
                          timingFunction: "ease-in-out",
                        }}
                        expandOnPrint
                      >
                        {item.value === "checkoutBtn" && (
                          <ButtonConfig
                            config={configCheckoutBtn}
                            hideDivider
                          />
                        )}
                      </Collapsible>
                    </div>
                  ))}

                  <Box paddingBlockStart="500" paddingBlockEnd="400">
                    <Divider />
                  </Box>

                  <Box paddingBlockStart="100" paddingBlockEnd="0">
                    <BlockStack gap="200">
                      <Text as="p" variant="bodyMd">
                        Add to cart button
                      </Text>
                      <ButtonConfig config={configAddToCartBtn} />
                    </BlockStack>
                  </Box>

                  <Box paddingBlockEnd="0">
                    <BlockStack gap="200">
                      <Text as="p" variant="bodyMd">
                        Choose variant button
                      </Text>

                      <ButtonConfig
                        config={configChooseVariantBtn}
                        hideDivider
                        showInlineOption
                      />
                    </BlockStack>
                  </Box>
                </BlockStack>
              </BlockStack>
            </Card>
          </InlineGrid>

          {smUp ? <Divider /> : null}
        </BlockStack>
      </Box>
      <Modal
        title="Select B2B Pricing"
        open={showModalB2BPricing}
        onClose={() => setShowModalB2BPricing(false)}
        primaryAction={{
          content: "Select",
          onAction: () => {
            handleSavePricingSelection();
            setShowModalB2BPricing(false);
          },
          disabled:
            activeB2bPricing.length === 0 ||
            (selectedPricingRows.length ===
              (selectPricingRule.value?.length || 0) &&
              (selectPricingRule.value || []).every((item: any) =>
                selectedPricingRows.includes(item.id.toString()),
              )),
        }}
        secondaryActions={[
          {
            content: "Cancel",
            onAction: () => setShowModalB2BPricing(false),
          },
        ]}
      >
        <div data-qof-b2b-picker="true">
          <style>
            {`
              [data-qof-b2b-picker="true"] .Polaris-IndexTable__TableCell {
                padding-top: 10px;
                padding-bottom: 10px;
                transition: background-color 140ms ease;
              }

              [data-qof-b2b-picker="true"] .Polaris-IndexTable__TableRow:hover .Polaris-IndexTable__TableCell {
                background-color: #f6f6f7;
              }

              [data-qof-b2b-picker="true"] .Polaris-IndexTable__TableRow--selected .Polaris-IndexTable__TableCell {
                background-color: #ececed !important;
              }

              [data-qof-b2b-picker="true"] .Polaris-IndexTable__TableRow--selected:hover .Polaris-IndexTable__TableCell {
                background-color: #e5e5e7 !important;
              }

              [data-qof-b2b-picker="true"] .Polaris-IndexTable__TableCell--first::after {
                box-shadow: none;
              }
            `}
          </style>

          <IndexTable
            resourceName={{
              singular: "pricing rule",
              plural: "pricing rules",
            }}
            headings={[
              { title: "Name" },
              { title: "Type" },
              { title: "Priority" },
            ]}
            promotedBulkActions={[]}
            itemCount={activeB2bPricing.length}
            selectedItemsCount={
              allResourcesSelected ? "All" : selectedPricingRows.length
            }
            onSelectionChange={handlePricingSelectionChange}
          >
            {activeB2bPricing.map((item: any, index: number) => (
              <IndexTable.Row
                key={item.id}
                id={item.id.toString()}
                position={index}
                selected={selectedPricingRows.includes(item.id.toString())}
              >
                <IndexTable.Cell>
                  <Box width="150px" paddingBlock="100">
                    <span className="qof-b2b-pricing-name">
                      <Text
                        as="span"
                        variant="bodyMd"
                        fontWeight="semibold"
                        truncate
                      >
                        {item.name}
                      </Text>
                    </span>
                  </Box>
                </IndexTable.Cell>
                <IndexTable.Cell>
                  <Box paddingBlock="100">
                    <Text as="span" variant="bodyMd" tone="subdued">
                      {item.settingB2BPricingType}
                    </Text>
                  </Box>
                </IndexTable.Cell>
                <IndexTable.Cell>
                  <Box paddingBlock="100">
                    <Text as="span" variant="bodyMd" tone="subdued">
                      {item.priority}
                    </Text>
                  </Box>
                </IndexTable.Cell>
              </IndexTable.Row>
            ))}
          </IndexTable>
        </div>
      </Modal>
    </Page>
  );
}

const ButtonConfig = ({
  config,
  hideDivider,
  showInlineOption,
}: {
  config: Field<any>;
  hideDivider?: boolean;
  showInlineOption?: boolean;
}) => {
  const handleChange = (value: any, key: string) => {
    config.onChange({ ...config.value, [key]: value });
  };
  return (
    <>
      <Box paddingBlockEnd="0">
        <BlockStack gap="200">
          <Grid
            gap={{
              xs: "8px 16px",
              sm: "8px 16px",
              md: "8px 16px",
              lg: "8px 16px",
              xl: "8px 16px",
            }}
          >
            <Grid.Cell
              columnSpan={{
                xs: 6,
                sm: 3,
                md: 3,
                lg: 6,
                xl: 6,
              }}
            >
              <ColorPicker
                label="Button color"
                color={config.value.buttonColor}
                onchangeColor={(value: string) => {
                  handleChange(value, "buttonColor");
                }}
              />
            </Grid.Cell>

            <Grid.Cell
              columnSpan={{
                xs: 6,
                sm: 3,
                md: 3,
                lg: 6,
                xl: 6,
              }}
            >
              <ColorPicker
                label="Button text color"
                color={config.value.textColor}
                onchangeColor={(value: string) => {
                  handleChange(value, "textColor");
                }}
              />
            </Grid.Cell>
          </Grid>

          <RangeSlider
            output
            label="Button radius"
            min={0}
            max={40}
            value={config.value.buttonRadius}
            onChange={(value: number) => {
              handleChange(value, "buttonRadius");
            }}
            suffix={
              <p
                style={{
                  minWidth: "24px",
                  textAlign: "right",
                }}
              >
                {config.value.buttonRadius}px
              </p>
            }
          />

          {showInlineOption && (
            <Checkbox
              label="Show variant selector inline rather than in a popup"
              checked={config.value.isVariantSelectorInline}
              onChange={(val: boolean) => {
                handleChange(val, "isVariantSelectorInline");
              }}
            />
          )}
        </BlockStack>
      </Box>
      {!hideDivider && (
        <Box paddingBlockStart="500" paddingBlockEnd="400">
          <Divider />
        </Box>
      )}
    </>
  );
};

// const ValueConfig = ({
//   label,
//   text,
// }: {
//   text: Field<string>;
//   label: string;
// }) => {
//   return (
//     <TextField
//       onBlur={() => {
//         text.onChange(text.value?.trim() || text.defaultValue);
//       }}
//       label={label}
//       id="valueText"
//       value={text?.value}
//       onChange={text?.onChange}
//       autoComplete="off"
//     />
//   );
// };
