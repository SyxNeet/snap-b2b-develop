import { DragDropContext } from "@hello-pangea/dnd";
import {
  type ActionFunctionArgs,
  data as dataAction,
  type LoaderFunctionArgs,
} from "@remix-run/node";
import {
  useActionData,
  useLoaderData,
  useNavigate,
  useNavigation,
  useSubmit,
} from "@remix-run/react";
import { SaveBar } from "@shopify/app-bridge-react";
import {
  Banner,
  BlockStack,
  Box,
  Button,
  InlineGrid,
  InlineStack,
  Layout,
  List,
  Page,
  Spinner,
  Text,
} from "@shopify/polaris";
import { AlertTriangleIcon } from "@shopify/polaris-icons";
import {
  notEmpty,
  useDynamicList,
  useField,
  useForm,
} from "@shopify/react-form";
import { useEffect, useRef, useState, useMemo } from "react";
import ConditionalModal from "~/components/FormBuilder/ConditionalModal";
import { GuidelineFormBuilder } from "~/components/FormBuilder/GuidelineFormBuilder";
import { LeftSide } from "~/components/FormBuilder/LeftSide";
import { RightSide } from "~/components/FormBuilder/RightSide";
import prisma from "~/services/db.server";
import { getActiveSubscription } from "~/services/pricing-plan.server";
import {
  getFormById,
  updatePageMetafield,
  updateRegistrationFormIdsMetafield,
  upsertPage,
} from "~/services/registration.server";
import { upsertAppMetafields } from "~/services/shopify-metafields.server";
import { authenticate } from "~/services/shopify.server";
import {
  checkDuplicatePageHandle,
  upsertB2bTemplate,
} from "~/services/theme.server";
import { SAVE_BAR_ID } from "~/utils/constants";
import { generateUniqueId } from "~/utils/helper";
import type {
  AppearanceSettings,
  Form,
  Question,
} from "~/utils/interfaces/registration";
import { findStorePublicLanguages } from "~/services/shopify-markets.server";
import { translateTextWithPlaceholders } from "~/utils/translation-helper";
import {
  getTranslationData,
  upsertTranslationData,
  upsertB2BMetafieldTranslate,
  updateRegistrationFormIdsMetafield as updateRegistrationFormIdsMetafieldV2,
} from "~/services/b2b-translation.server";
import TabButton from "~/routes/app.translation/components/TabButton";
import { PopoverCustom } from "~/routes/app.translation/components/PopoverCustom";
import { compareObject } from "~/lib/utils";

const initFormQuestionsBasic: Question[] = [
  {
    type: "textResponse",
    id: generateUniqueId(),
    config: {
      label: "First name",
      description: "",
      errorMessage: "",
      required: false,
      placeholder: "",
      saveAs: "firstName",
      columnWidth: "50",
      hideLabel: false,
    },
  },
  {
    id: generateUniqueId(),
    type: "textResponse",
    config: {
      label: "Last name",
      description: "",
      errorMessage: "",
      required: false,
      placeholder: "",
      saveAs: "lastName",
      columnWidth: "50",
      hideLabel: false,
    },
  },
  {
    type: "textResponse",
    id: generateUniqueId(),
    config: {
      label: "Email",
      description: "",
      errorMessage: "",
      required: true,
      placeholder: "",
      saveAs: "email",
      columnWidth: "50",
      hideLabel: false,
    },
  },
  {
    type: "textResponse",
    id: generateUniqueId(),
    config: {
      label: "Phone",
      description: "",
      errorMessage: "",
      required: false,
      placeholder: "",
      saveAs: "phoneNumber",
      columnWidth: "50",
      hideLabel: false,
    },
  },
  {
    type: "textResponse",
    id: generateUniqueId(),
    config: {
      label: "Password",
      description: "",
      errorMessage: "",
      required: true,
      placeholder: "",
      saveAs: "password",
      columnWidth: "100",
      hideLabel: false,
    },
  },
  {
    type: "textResponse",
    id: generateUniqueId(),
    config: {
      label: "Address",
      description: "",
      errorMessage: "",
      required: true,
      placeholder: "",
      saveAs: "address",
      columnWidth: "100",
      hideLabel: false,
    },
  },
  {
    type: "textResponse",
    id: generateUniqueId(),
    config: {
      label: "City",
      description: "",
      errorMessage: "",
      required: false,
      placeholder: "",
      saveAs: "city",
      columnWidth: "50",
      hideLabel: false,
    },
  },
  {
    type: "textResponse",
    id: generateUniqueId(),
    config: {
      label: "Postal/Zip",
      description: "",
      errorMessage: "",
      required: false,
      placeholder: "",
      saveAs: "postalCode",
      columnWidth: "50",
      hideLabel: false,
    },
  },
  {
    type: "dropdown",
    id: generateUniqueId(),
    config: {
      label: "Country",
      description: "",
      errorMessage: "",
      required: false,
      placeholder: "",
      dropType: "country",
      columnWidth: "50",
      hideLabel: false,
    },
  },
  {
    type: "dropdown",
    id: generateUniqueId(),
    config: {
      label: "State/Region",
      description: "",
      errorMessage: "",
      required: false,
      placeholder: "",
      dropType: "state",
      columnWidth: "50",
      hideLabel: false,
    },
  },
];

const initFormQuestionsMultiStep: Question[][] = [
  [
    // Step 1
    {
      type: "textResponse",
      id: generateUniqueId(),
      step: 1,
      config: {
        label: "Company name",
        description: "",
        errorMessage: "",
        required: false,
        placeholder: "",
        saveAs: "company",
        columnWidth: "100",
        hideLabel: false,
      },
    },
    {
      type: "textResponse",
      id: generateUniqueId(),
      step: 1,
      config: {
        label: "Address",
        description: "",
        required: false,
        placeholder: "",
        saveAs: "address",
        columnWidth: "50",
        hideLabel: false,
      },
    },
    {
      type: "textResponse",
      id: generateUniqueId(),
      step: 1,
      config: {
        label: "Apartment, suite, etc",
        description: "",
        errorMessage: "",
        required: false,
        placeholder: "",
        saveAs: "note",
        columnWidth: "50",
        hideLabel: false,
      },
    },
    {
      type: "textResponse",
      id: generateUniqueId(),
      step: 1,
      config: {
        label: "City",
        description: "",
        errorMessage: "",
        required: false,
        placeholder: "",
        saveAs: "city",
        columnWidth: "50",
        hideLabel: false,
      },
    },
    {
      type: "textResponse",
      id: generateUniqueId(),
      step: 1,
      config: {
        label: "Postal/Zip",
        description: "",
        errorMessage: "",
        required: false,
        placeholder: "",
        saveAs: "postalCode",
        columnWidth: "50",
        hideLabel: false,
      },
    },
    {
      type: "dropdown",
      id: generateUniqueId(),
      step: 1,
      config: {
        label: "Country",
        description: "",
        errorMessage: "",
        required: false,
        placeholder: "",
        dropType: "country",
        columnWidth: "50",
        hideLabel: false,
      },
    },
    {
      type: "dropdown",
      id: generateUniqueId(),
      step: 1,
      config: {
        label: "State/Region",
        description: "",
        errorMessage: "",
        required: false,
        placeholder: "",
        dropType: "state",
        columnWidth: "50",
        hideLabel: false,
      },
    },
  ],
  [
    // Step 2
    {
      type: "textResponse",
      id: generateUniqueId(),
      step: 2,
      config: {
        label: "First name",
        description: "",
        errorMessage: "",
        required: false,
        placeholder: "",
        saveAs: "firstName",
        columnWidth: "50",
        hideLabel: false,
      },
    },
    {
      id: generateUniqueId(),
      type: "textResponse",
      step: 2,
      config: {
        label: "Last name",
        description: "",
        errorMessage: "",
        required: false,
        placeholder: "",
        saveAs: "lastName",
        columnWidth: "50",
        hideLabel: false,
      },
    },
    {
      type: "textResponse",
      id: generateUniqueId(),
      step: 2,
      config: {
        label: "Email",
        description: "",
        errorMessage: "",
        required: true,
        placeholder: "",
        saveAs: "email",
        columnWidth: "100",
        hideLabel: false,
      },
    },
    {
      type: "textResponse",
      id: generateUniqueId(),
      step: 2,
      config: {
        label: "Password",
        description: "",
        errorMessage: "",
        required: true,
        placeholder: "",
        saveAs: "password",
        columnWidth: "100",
        hideLabel: false,
      },
    },
  ],
];

export const getDefaultAppearanceSettings = (): AppearanceSettings => ({
  formWidth: "600",
  fontSize: "14",
  fontWeight: "medium",
  headingColor: "#303030",
  labelColor: "#303030",
  inputFieldColor: "#303030",
  primaryButtonColor: "#303030",
  secondaryButtonColor: "#FFFFFF",
  backgroundType: "solid",
  backgroundColor1: "#FFFFFF",
  backgroundColor2: "#E2D1C3",
});

export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const {
    session: { shop },
    admin,
  } = await authenticate.admin(request);
  const { id } = params;

  const [formsCount, registrationTranslationData, shopLocales] =
    await Promise.all([
      prisma.registrationForm.count({
        where: { shop },
      }),
      id === "new"
        ? null
        : getTranslationData(shop, String(id) as string, "registration_form"),
      findStorePublicLanguages(admin),
    ]);

  let form: Form;
  if (id === "new") {
    const url = new URL(request.url);
    const template = url.searchParams.get("template") || "basic";

    let questions;
    if (template === "multi-step") {
      questions = initFormQuestionsMultiStep.flat();
    } else {
      questions = initFormQuestionsBasic;
    }

    form = {
      status: true,
      formName: "Form name",
      ctaButton: "Submit",
      handle: "",
      title: "Wholesale Registration Form",
      subTitle: "",
      approval: "auto",
      exemptTax: "no",
      submitMessage: "Your form has been recorded!",
      template: template as "basic" | "multi-step",
      rules: [],
      questions,
      customerTag: "snap-b2b",
      autoTag: true,
      appearanceSettings: getDefaultAppearanceSettings(),
      previosButton: "Previous",
      nextButton: "Next",
    } as any;
  } else {
    form = (await getFormById(shop, +(id as any))) as any;
    if (!form) throw new Error("");

    // Handle backward compatibility for new fields
    if (!form.template) {
      form.template = "basic";
    }
    if (!form.appearanceSettings) {
      form.appearanceSettings = getDefaultAppearanceSettings();
    }
    if (!form.subTitle) {
      form.subTitle = "";
    }
    if (!form.previosButton) {
      form.previosButton = "Previous";
    }
    if (!form.nextButton) {
      form.nextButton = "Next";
    }
  }
  return {
    form,
    shop,
    isFirstForm: formsCount === 0,
    registrationTranslationData,
    shopLocales,
  };
};

export const action = async ({ request, params }: ActionFunctionArgs) => {
  try {
    const { session, admin } = await authenticate.admin(request);
    const { id: paramId } = params as any;
    let id = paramId;
    // const formData = await request.formData();
    // Handle translation save
    // if (formData.get("action") === "saveTranslation") {
    //   const dataForm = formData.get("data") as string;

    //   if (!dataForm) {
    //     throw new Error("No translation data provided");
    //   }

    //   const parsedData = JSON.parse(dataForm);
    //   if (!parsedData || typeof parsedData !== "object") {
    //     throw new Error("Invalid translation data format");
    //   }

    //   const dataTranslate = await upsertB2BTranslationData(
    //     parsedData,
    //     session.shop,
    //   );

    //   await upsertB2BMetafieldTranslate(
    //     admin.graphql,
    //     JSON.stringify(dataTranslate),
    //   );

    //   return { success: true, message: "Translations saved successfully" };
    // }
    // Handle form save

    const {
      data,
      translations,
      updateHandle,
      pageId: formPageId,
    } = await request.json();
    const { handle, title, formName } = data;

    let pageId: number;
    let form: any;

    await upsertB2bTemplate(admin, session);
    const isDuplicatePageHandle = await checkDuplicatePageHandle({
      admin,
      session,
      pageId: formPageId,
      handle,
    });

    // Check if page handle is duplicate
    if (isDuplicatePageHandle) {
      return dataAction(
        {
          success: false,
          ec: 701,
        },
        {
          status: 400,
        },
      );
    }
    if (id === "new") {
      // Check if user have active subscription
      const activeSubscription = await getActiveSubscription(admin.graphql);

      if (
        activeSubscription.currentAppInstallation.activeSubscriptions.length ===
        0
      ) {
        const merchant = await prisma.merchant.findFirst({
          where: {
            shop: session.shop,
          },
        });

        if (merchant?.subscriptionPlan === "freeV0") {
          const totalActiveForms = await prisma.registrationForm.count({
            where: {
              shop: session.shop,
              status: true,
            },
          });
          if (totalActiveForms >= 1) {
            throw new Error("LIMIT_SUBSCRIPTION_REACHED");
          }
        }
      }

      pageId = await upsertPage({
        admin,
        session,
        handle,
        title: "SnapB2B - " + formName,
        templateSuffix: "snap-b2b",
        bodyHtml: '<div id="sb2b-page-content"></div',
      });
      form = await prisma.registrationForm.create({
        data: { ...data, shop: session.shop, pageId: pageId.toString() },
      });

      // Update id to the newly created form's id for translation saving
      id = form.id;
    } else {
      id = +(id as any);
      if (data.status) {
        const activeSubscription = await getActiveSubscription(admin.graphql);
        if (
          activeSubscription.currentAppInstallation.activeSubscriptions
            .length === 0
        ) {
          const merchant = await prisma.merchant.findFirst({
            where: {
              shop: session.shop,
            },
          });
          if (merchant?.subscriptionPlan === "freeV0") {
            const totalActiveForms = await prisma.registrationForm.count({
              where: {
                shop: session.shop,
                status: true,
                id: {
                  not: id,
                },
              },
            });
            if (totalActiveForms >= 1) {
              throw new Error("LIMIT_SUBSCRIPTION_REACHED");
            }
          }
        }
      }

      form = await prisma.registrationForm.update({
        where: { id },
        data,
      });
      pageId = +(form.pageId as any);
      if (updateHandle)
        await upsertPage({
          admin,
          session,
          id: pageId,
          handle,
          title,
          bodyHtml: '<div id="sb2b-page-content"></div',
        });
    }

    const forms = await prisma.registrationForm.findMany({
      where: { shop: session.shop },
    });

    // Handle translations if provided (for both new and existing forms)
    let translationError: Error | null = null;
    if (translations) {
      try {
        const parsedTranslations = JSON.parse(translations);
        if (parsedTranslations && typeof parsedTranslations === "object") {
          // Use the actual form id (id has been updated for new forms)
          const dataTranslate = await upsertTranslationData(
            parsedTranslations,
            session.shop,
            String(id) as string,
            "registration_form",
          );

          await upsertB2BMetafieldTranslate(
            admin.graphql,
            String(id),
            "registration_form",
            JSON.stringify(dataTranslate),
          );

          // Update the list of registration form IDs
          await updateRegistrationFormIdsMetafieldV2(
            session.shop,
            admin.graphql,
          );
        }
      } catch (error) {
        translationError =
          error instanceof Error ? error : new Error("Translation save failed");
        console.error("Failed to save translations:", translationError);
        // Don't fail the entire operation if translations fail
        // But we could return a warning if needed
      }
    } else {
      console.log("No translations to save");
    }

    await Promise.all([
      updatePageMetafield(admin, "gid://shopify/Page/" + pageId, {
        type: "registration",
        form,
      }),
      updateRegistrationFormIdsMetafield(session.shop, admin.graphql),
      upsertAppMetafields({
        graphql: admin.graphql,
        namespace: "setting",
        key: "registration-forms" as any,
        type: "json",
        value: JSON.stringify(forms),
      }),
    ]);

    // Return success with any translation errors if they occurred
    const result: any = { success: true };
    if (translations && translationError) {
      result.translationError = translationError.message;
    }

    return result;
  } catch (error) {
    // console.error(error);
    return dataAction(
      {
        success: false,
        error: error instanceof Error ? error.message : JSON.stringify(error),
      },
      {
        status: 400,
      },
    );
  }
};

export default function Registration() {
  const { form, shop, isFirstForm, registrationTranslationData, shopLocales } =
    useLoaderData<typeof loader>();
  const actionData = useActionData<any>();
  const submit = useSubmit();
  const navigation = useNavigation();
  const navigate = useNavigate();

  const selectedTab = useField(0);
  const editingQuestionId = useField<number | undefined>(undefined);
  const showCondition = useField<boolean>(false);
  const submitErrors = useField<string[]>([]);
  const [isShowingGuideline, setIsShowingGuideline] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [isFormTitleSelected, setIsFormTitleSelected] = useState(false);

  // Translation state
  const [activeLanguage, setActiveLanguage] = useState<string>("Default");
  const [openPopover, setOpenPopover] = useState(false);
  // Helper function to get initial selected languages
  const getInitialSelectedLanguages = () => {
    if (!registrationTranslationData || !registrationTranslationData.language)
      return [];

    // Handle data from TranslationData table
    const languageData = registrationTranslationData.language;

    if (Array.isArray(languageData)) {
      return languageData
        .filter((lang): lang is string => typeof lang === "string")
        .filter((lang) =>
          shopLocales?.some((shopLocale: any) => shopLocale.locale === lang),
        );
    }
    return [];
  };

  const [isTranslating, setIsTranslating] = useState<boolean>(false);
  const [translatingLanguage, setTranslatingLanguage] = useState<string>("");
  const [isDirtyTranslation, setIsDirtyTranslation] = useState<boolean>(false);

  // Memoize serializeDefault to avoid recreation on every render
  const memoizedSerializeDefault = useMemo(() => {
    const serializeDefault = (defaultData: RegistrationTranslationValues) => {
      try {
        return JSON.stringify({
          formTexts: defaultData?.formTexts || {},
          questions: Array.isArray(defaultData?.questions)
            ? defaultData.questions.map((q) => ({
                id: q.id,
                type: q.type,
                config: q.config || {},
              }))
            : [],
        });
      } catch {
        return "";
      }
    };
    return serializeDefault;
  }, []);

  // Translation state management
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(() =>
    getInitialSelectedLanguages(),
  );

  // Auto-switch tab when entering translation mode
  useEffect(() => {
    const isTranslationMode = activeLanguage !== "Default";

    // If entering translation mode and currently on Element tab (index 0), switch to Settings tab (index 1)
    if (isTranslationMode && selectedTab.value === 0) {
      selectedTab.onChange(1);
    }
    // If exiting translation mode (going back to Default) and not on Element tab, switch to Element tab
  }, [activeLanguage, selectedTab]);

  useEffect(() => {
    if (activeLanguage === "Default") {
      return;
    }
    let cancelled = false;
    const currentDefaultData = {
      questions: questions.value as Question[],
      formTexts: {
        title: settings.title.value,
        subTitle: settings.subTitle?.value || "",
        ctaButton: settings.ctaButton.value,
        previosButton: settings.previosButton?.value || "Previous",
        nextButton: settings.nextButton?.value || "Next",
        submitMessage: settings.submitMessage.value,
      },
    };
    const currentLanguageData =
      translationsState[activeLanguage]._defaultSnapshot;

    const isTheSame = compareObject(
      currentDefaultData,
      JSON.parse(currentLanguageData || "{}"),
    );
   

    const run = async () => {
      if (cancelled) return;
      const result = await getTranslateByLanguage(
        activeLanguage,
        currentDefaultData,
      );
      if (!cancelled && result) {
        setTranslationsState((prev) => ({
          ...prev,
          [activeLanguage]: {
            ...result,
            _defaultSnapshot: JSON.stringify(currentDefaultData),
          },
        }));
        setIsDirtyTranslation(true);
      }
    };
    if (!isTheSame) {
      void run();
      return () => {
        cancelled = true;
      };
    }
  }, [activeLanguage]);

  type RegistrationTranslationValues = {
    formTexts: {
      title: string;
      subTitle: string;
      ctaButton: string;
      previosButton: string;
      nextButton: string;
      submitMessage: string;
    };
    questions: Question[];
    _defaultSnapshot?: string;
  };

  type RegistrationTranslationsState = Record<
    string,
    RegistrationTranslationValues
  >;

  const [translationsState, setTranslationsState] =
    useState<RegistrationTranslationsState>(() => {
      const start: RegistrationTranslationsState = {};

      // Handle data from TranslationData table
      if (registrationTranslationData?.translations) {
        const existingTranslations = registrationTranslationData.translations;

        // Copy existing translations with proper type handling
        if (
          existingTranslations &&
          typeof existingTranslations === "object" &&
          !Array.isArray(existingTranslations)
        ) {
          Object.keys(existingTranslations).forEach((lang) => {
            const translation = (existingTranslations as Record<string, any>)[
              lang
            ];
            if (
              translation &&
              typeof translation === "object" &&
              !Array.isArray(translation)
            ) {
              start[lang] = {
                ...(translation as RegistrationTranslationValues),
              };
            }
          });
        }
      }

      const existingLanguages = Object.keys(
        registrationTranslationData?.translations || ({} as any),
      );
      const unpublishedLanguages = existingLanguages.filter(
        (locale) =>
          !shopLocales?.some((shopLocale: any) => {
            if (shopLocale.primary && locale === "Default") {
              return true;
            }
            return shopLocale.locale === locale;
          }),
      );
      unpublishedLanguages.forEach((locale) => {
        delete start[locale];
      });

      // Set default translation
      const defaultData = {
        formTexts: {
          title: form.title,
          subTitle: form.subTitle || "",
          ctaButton: form.ctaButton,
          previosButton: form.previosButton || "Previous",
          nextButton: form.nextButton || "Next",
          submitMessage: form.submitMessage,
        },
        questions: form.questions as Question[],
      };

      start.Default = {
        ...defaultData,
      };

      // Sync existing translations' snapshots with current default
      if (registrationTranslationData?.translations) {
        Object.keys(start).forEach((lang) => {
          if (lang !== "Default" && start[lang]) {
            start[lang] = {
              ...start[lang],
              _defaultSnapshot: (
                registrationTranslationData.translations as Record<string, any>
              )[lang]._defaultSnapshot, // Sync with current default snapshot
            };
          }
        });
      }

      return start;
    });

  const [originalTranslationsState, setOriginalTranslationsState] =
    useState<RegistrationTranslationsState | null>(null);
  const [originalSelectedLanguages, setOriginalSelectedLanguages] = useState<
    string[]
  >([]);

  // Set translation if changed (similar to app.translation logic)
  const setTranslationIfChanged = (
    lang: string,
    nextPayload: RegistrationTranslationValues,
  ) => {
    const current = translationsState[lang];

    // Simple comparison - in production you might want deeper comparison
    const changed =
      JSON.stringify(current?.formTexts) !==
        JSON.stringify(nextPayload?.formTexts) ||
      JSON.stringify(current?.questions) !==
        JSON.stringify(nextPayload?.questions);

    if (!changed) return;

   
    setTranslationsState((prev) => ({
      ...prev,
      [lang]: {
        ...nextPayload,
      },
    }));

    setIsDirtyTranslation(true);
  };

  // Translation helper functions
  const getTranslateByLanguage = async (
    targetLanguage: string,
    defaultValue: RegistrationTranslationValues,
  ) => {
    try {
      if (!targetLanguage || targetLanguage === "Default") {
        return null;
      }

      setIsTranslating(true);
      setTranslatingLanguage(targetLanguage);

      // Translate form texts
      const formTextPromises = [
        translateTextWithPlaceholders(
          defaultValue.formTexts.title,
          targetLanguage,
        ),
        translateTextWithPlaceholders(
          defaultValue.formTexts.subTitle,
          targetLanguage,
        ),
        translateTextWithPlaceholders(
          defaultValue.formTexts.ctaButton,
          targetLanguage,
        ),
        translateTextWithPlaceholders(
          defaultValue.formTexts.previosButton,
          targetLanguage,
        ),
        translateTextWithPlaceholders(
          defaultValue.formTexts.nextButton,
          targetLanguage,
        ),
        translateTextWithPlaceholders(
          defaultValue.formTexts.submitMessage,
          targetLanguage,
        ),
        translateTextWithPlaceholders("This field is required", targetLanguage),
        translateTextWithPlaceholders(
          "Password must be at least 8 characters long",
          targetLanguage,
        ),
        translateTextWithPlaceholders(
          "A file is too large. Max size is 20MB.",
          targetLanguage,
        ),
        translateTextWithPlaceholders(
          "The total size of the files is too large. Max size is 50MB.",
          targetLanguage,
        ),
        translateTextWithPlaceholders(
          "Click to upload or drag and drop",
          targetLanguage,
        ),
      ];

      const [
        title,
        subTitle,
        ctaButton,
        previosButton,
        nextButton,
        submitMessage,
        errorMessageRequired,
        errorMessagePassword,
        maxSizePerFileErrorMessage,
        totalSizeErrorMessage,
        clickToUploadMessage,
      ] = await Promise.all(formTextPromises);

      // Translate questions
      const translatedQuestions = await Promise.all(
        defaultValue.questions.map(async (question) => {
          const translatedQuestion = { ...question };

          if (question.config?.label) {
            translatedQuestion.config = {
              ...question.config,
              label: await translateTextWithPlaceholders(
                question.config.label,
                targetLanguage,
              ),
            };
          }

          if (question.config?.description) {
            translatedQuestion.config.description =
              await translateTextWithPlaceholders(
                question.config.description,
                targetLanguage,
              );
          }

          if (question.config?.errorMessage) {
            translatedQuestion.config.errorMessage =
              await translateTextWithPlaceholders(
                question.config.errorMessage,
                targetLanguage,
              );
          }

          if (question.config?.placeholder) {
            translatedQuestion.config.placeholder =
              await translateTextWithPlaceholders(
                question.config.placeholder,
                targetLanguage,
              );
          }

          // For dropdown, multipleChoice, checkbox - translate options but don't allow adding new ones
          if (
            question.config?.options &&
            Array.isArray(question.config.options)
          ) {
            translatedQuestion.config.options = await Promise.all(
              question.config.options.map(async (option: any) => ({
                ...option,
                value: await translateTextWithPlaceholders(
                  option.value,
                  targetLanguage,
                ),
              })),
            );
          }

          return translatedQuestion;
        }),
      );

      return {
        formTexts: {
          title,
          subTitle,
          ctaButton,
          previosButton,
          nextButton,
          submitMessage,
          errorMessageRequired,
          errorMessagePassword,
          maxSizePerFileErrorMessage,
          totalSizeErrorMessage,
          clickToUploadMessage,
        },
        questions: translatedQuestions,
        _defaultSnapshot: memoizedSerializeDefault(defaultValue),
      };
    } catch (error) {
      console.error(
        `Failed to translate to language ${targetLanguage}:`,
        error,
      );
      return null;
    } finally {
      setIsTranslating(false);
      setTranslatingLanguage("");
    }
  };

  // Handle language selection changes
  const handleSelectedLanguagesChange = async (langs: string[]) => {
    const prev = selectedLanguages;
    setSelectedLanguages(langs);

    setIsDirtyTranslation(true);

    const newlyAdded = langs.filter(
      (l) => l !== "Default" && !prev.includes(l),
    );

    if (newlyAdded.length > 0) {
      const defaultValue = translationsState.Default;

      for (const lang of newlyAdded) {
        const result = await getTranslateByLanguage(lang, defaultValue);
        if (result) {
          setTranslationIfChanged(lang, {
            ...result,
            _defaultSnapshot: JSON.stringify(defaultValue),
          });
        }
      }
    }
  };

  // Update translation field helper
  const updateTranslationField = (fieldPath: string, value: string) => {
    if (activeLanguage === "Default") return;

    // Save original state if this is the first change

    setTranslationsState((prev) => {
      const updated = { ...prev };
      const langData = updated[activeLanguage] || {
        formTexts: {
          title: "",
          subTitle: "",
          ctaButton: "",
          previosButton: "",
          nextButton: "",
          submitMessage: "",
        },
        questions: [],
      };

      // Update the specific field
      const pathParts = fieldPath.split(".");
      let current: any = langData;
      for (let i = 0; i < pathParts.length - 1; i++) {
        if (!current[pathParts[i]]) {
          current[pathParts[i]] = {};
        }
        current = current[pathParts[i]];
      }
      current[pathParts[pathParts.length - 1]] = value;

      updated[activeLanguage] = {
        ...langData,
      };

      return updated;
    });

    setIsDirtyTranslation(true);
  };

  // Update question translation field
  const updateQuestionTranslation = (
    questionId: number,
    fieldPath: string,
    value: any,
  ) => {
    if (activeLanguage === "Default") return;

    // Save original state if this is the first change

    setTranslationsState((prev) => {
      const updated = { ...prev };
      const langData = updated[activeLanguage] || {
        formTexts: {
          title: "",
          subTitle: "",
          ctaButton: "",
          previosButton: "",
          nextButton: "",
          submitMessage: "",
        },
        questions: [...(prev.Default?.questions || [])],
      };

      const updatedQuestions = langData.questions.map((q) => {
        if (q.id === questionId) {
          if (fieldPath === "config") {
            return {
              ...q,
              config: value,
            };
          } else {
            // Handle nested field paths like "config.label", "config.description", etc.
            const pathParts = fieldPath.split(".");
            let updatedQuestion = { ...q };
            let current: any = updatedQuestion;

            for (let i = 0; i < pathParts.length - 1; i++) {
              const part = pathParts[i];
              if (!current[part]) {
                current[part] = {};
              }
              current[part] = { ...current[part] };
              current = current[part];
            }

            current[pathParts[pathParts.length - 1]] = value;
            return updatedQuestion;
          }
        }
        return q;
      });

      updated[activeLanguage] = {
        ...langData,
        questions: updatedQuestions,
      };

      return updated;
    });

    setIsDirtyTranslation(true);
  };

  // Create translated questions dynamic list
  const createTranslatedQuestions = () => {
    if (activeLanguage === "Default") {
      return questions;
    }

    const translatedQuestions =
      currentLanguageData?.questions || questions.value;

    // Debug: Log to check if we're getting the right data

    // Create translated fields for each question
    const translatedFields = translatedQuestions.map(
      (question: Question, index: number) => {
        // Find the original field by question ID instead of relying on index
        const originalFieldIndex = questions.value.findIndex(
          (q) => q.id === question.id,
        );
        const originalField =
          originalFieldIndex >= 0
            ? questions.fields[originalFieldIndex]
            : questions.fields[index];
        if (!originalField) return originalField;

        // Create translated config field with proper merging
        const translatedConfigValue = {
          ...originalField.config.value,
          // Override with translated values if they exist
          ...(question.config || {}),
        };

        const translatedConfig = {
          ...originalField.config,
          value: translatedConfigValue,
          onChange: (newConfig: any) => {
            if (activeLanguage === "Default") {
              // In Default language, update the original field directly
              if (originalField.config.onChange) {
                originalField.config.onChange(newConfig);
              }
            } else {
              // In translation language, only update translation state
              updateQuestionTranslation(question.id, "config", newConfig);
            }
          },
        };

        return {
          ...originalField,
          config: translatedConfig,
        };
      },
    );

    return {
      ...questions,
      value: translatedQuestions,
      fields: translatedFields,
      onChange: (newQuestions: Question[]) => {
        // Update translation state when questions change
        setTranslationsState((prev) => ({
          ...prev,
          [activeLanguage]: {
            ...prev[activeLanguage],
            questions: newQuestions,
            isDifferent: true,
          },
        }));
        setIsDirtyTranslation(true);
      },
      // Override methods to handle translation updates
      addItem: (question: Question) => {
        if (activeLanguage === "Default") {
          questions.addItem(question);
        } else {
          // Update translation state for non-default languages
          setTranslationsState((prev) => {
            const updated = { ...prev };
            const langData = updated[activeLanguage] || {
              formTexts: prev.Default?.formTexts || {
                title: "",
                subTitle: "",
                ctaButton: "",
                previosButton: "",
                nextButton: "",
                submitMessage: "",
              },
              questions: [...(prev.Default?.questions || [])],
            };

            const updatedQuestions = [...langData.questions, question];

            updated[activeLanguage] = {
              ...langData,
              questions: updatedQuestions,
            };

            return updated;
          });
          setIsDirtyTranslation(true);
        }
      },
      removeItem: (index: number) => {
        if (activeLanguage === "Default") {
          questions.removeItem(index);
        } else {
          // Update translation state for non-default languages
          setTranslationsState((prev) => {
            const updated = { ...prev };
            const langData = updated[activeLanguage] || {
              formTexts: prev.Default?.formTexts || {
                title: "",
                subTitle: "",
                ctaButton: "",
                previosButton: "",
                nextButton: "",
                submitMessage: "",
              },
              questions: [...(prev.Default?.questions || [])],
            };

            const updatedQuestions = [...langData.questions];
            updatedQuestions.splice(index, 1);

            updated[activeLanguage] = {
              ...langData,
              questions: updatedQuestions,
            };

            return updated;
          });
          setIsDirtyTranslation(true);
        }
      },
      moveItem: (from: number, to: number) => {
        if (activeLanguage === "Default") {
          questions.moveItem(from, to);
        } else {
          // Update translation state for non-default languages
          setTranslationsState((prev) => {
            const updated = { ...prev };
            const langData = updated[activeLanguage] || {
              formTexts: prev.Default?.formTexts || {
                title: "",
                subTitle: "",
                ctaButton: "",
                previosButton: "",
                nextButton: "",
                submitMessage: "",
              },
              questions: [...(prev.Default?.questions || [])],
            };

            const updatedQuestions = [...langData.questions];
            const [movedItem] = updatedQuestions.splice(from, 1);
            updatedQuestions.splice(to, 0, movedItem);

            updated[activeLanguage] = {
              ...langData,
              questions: updatedQuestions,
            };

            return updated;
          });
          setIsDirtyTranslation(true);
        }
      },
      // Add method to handle individual question field updates
      updateQuestionField: (
        questionId: number,
        fieldPath: string,
        value: string,
      ) => {
        updateQuestionTranslation(questionId, fieldPath, value);
      },
    };
  };

  // Create dynamic field wrappers for translation editing
  const createTranslatedField = (
    originalField: any,
    translationPath: string,
    fallbackValue: string = "",
  ) => {
    if (activeLanguage === "Default") {
      return originalField;
    }

    const fieldKey = translationPath
      .split(".")
      .pop() as keyof typeof currentLanguageData.formTexts;

    // Check if the current language has a translation for this field
    const currentLangTranslation =
      translationsState[activeLanguage]?.formTexts?.[fieldKey];

    // If the current language has a translation (including empty string), use it
    // Otherwise, use the original field value or fallback
    const translatedValue =
      currentLangTranslation !== undefined
        ? currentLangTranslation
        : originalField.value || fallbackValue;

    return {
      ...originalField,
      value: translatedValue,
      onChange: (value: string) => {
        updateTranslationField(translationPath, value);
        // Force re-render by updating the translation state immediately
        setTranslationsState((prev) => {
          const updated = { ...prev };
          const langData = updated[activeLanguage] || {
            formTexts: {
              title: "",
              subTitle: "",
              ctaButton: "",
              previosButton: "",
              nextButton: "",
              submitMessage: "",
            },
            questions: [],
          };

          // Update the translation state immediately for real-time preview
          const updatedFormTexts = { ...langData.formTexts };
          updatedFormTexts[fieldKey] = value;

          updated[activeLanguage] = {
            ...langData,
            formTexts: updatedFormTexts,
          };

          return updated;
        });
      },
    };
  };

  // Get current language data for display
  const currentLanguageData = useMemo(() => {
    if (activeLanguage === "Default") {
      return translationsState.Default;
    }

    // First check if we have translation data for the current language
    const currentLangData = translationsState[activeLanguage];
    if (currentLangData) {
      return currentLangData;
    }

    // If no translation data exists for current language, return Default but mark as needing translation
    return {
      ...translationsState.Default,
    };
  }, [activeLanguage, translationsState]);

  const {
    fields: { rules, settings, appearanceSettings },
    dynamicLists: { questions },
    dirty,
    submit: submitForm,
    submitErrors: formErrors,
    reset,
  } = useForm({
    fields: {
      settings: {
        status: useField<Form["status"]>(form.status),
        formName: useField<Form["formName"]>({
          value: form.formName,
          validates: [notEmpty("Cannot leave blank")],
        }),
        ctaButton: useField<Form["ctaButton"]>({
          value: form.ctaButton,
          validates: [notEmpty("Cannot leave blank")],
        }),
        previosButton: useField<Form["previosButton"]>({
          value:
            form.template === "multi-step"
              ? form.previosButton || "Previous"
              : undefined,
          validates:
            form.template === "multi-step"
              ? [notEmpty("Cannot leave blank")]
              : [],
        }),
        nextButton: useField<Form["nextButton"]>({
          value:
            form.template === "multi-step"
              ? form.nextButton || "Next"
              : undefined,
          validates:
            form.template === "multi-step"
              ? [notEmpty("Cannot leave blank")]
              : [],
        }),
        handle: useField<Form["handle"]>({
          value: form.handle,
          validates: [
            notEmpty("Cannot leave blank"),
            (value) => {
              function isValidUrl(str: string) {
                const pattern = new RegExp(
                  "^([a-zA-Z]+:\\/\\/)?" + // protocol
                    "((([a-z\\d]([a-z\\d-]*[a-z\\d])*)\\.)+[a-z]{2,}|" + // domain name
                    "((\\d{1,3}\\.){3}\\d{1,3}))" + // OR IP (v4) address
                    "(\\:\\d+)?(\\/[-a-z\\d%_.~+]*)*" + // port and path
                    "(\\?[;&a-z\\d%_.~+=-]*)?" + // query string
                    "(\\#[-a-z\\d_]*)?$", // fragment locator
                  "i",
                );
                return pattern.test(str);
              }
              if (!isValidUrl("https://snapb2b.myshopify.com/" + value))
                return "Invalid URL";
            },
          ],
        }),
        approval: useField<Form["approval"]>(form.approval),
        exemptTax: useField<Form["exemptTax"]>(form.exemptTax),
        submitMessage: useField<Form["submitMessage"]>(form.submitMessage),
        customerTag: useField<Form["customerTag"]>({
          value: form.customerTag,
          validates: (value) => {
            if (autoTagRef.current && !value) return "Cannot leave blank";
          },
        }),
        autoTag: useField<Form["autoTag"]>(form.autoTag),
        title: useField<Form["title"]>(form.title),
        subTitle: useField<Form["subTitle"]>(form.subTitle),
      },
      appearanceSettings: useField<Form["appearanceSettings"]>(
        form.appearanceSettings || getDefaultAppearanceSettings(),
      ),
      rules: useField<Form["rules"]>(form.rules as any),
    },
    dynamicLists: {
      questions: useDynamicList<Question>(
        form.questions as any,
        (question: Question) => question,
      ),
    },
    onSubmit: async ({ rules, settings }) => {
      const requiredSaveAss = ["email"];
      const lostSaveAss = requiredSaveAss.filter(
        (item) => !questions.value.find((q) => q.config?.saveAs === item),
      );
      if (actionData?.data?.error === "LIMIT_SUBSCRIPTION_REACHED") {
        setReachBanner(true);
      }
      if (lostSaveAss.length > 0) {
        submitErrors.onChange([
          `Missing required field(s): ${lostSaveAss.join(", ")}`,
        ]);
      } else {
        submitErrors.onChange([]);

        editingQuestionId.onChange(undefined);

        const submitData = {
          questions: questions.value,
          ...settings,
          rules,
          appearanceSettings: appearanceSettings.value,
          template: form.template,
        };

        // If not multi-step, remove previosButton and nextButton
        if (form.template !== "multi-step") {
          delete submitData.previosButton;
          delete submitData.nextButton;
        } else {
          // Ensure default values for multi-step
          if (!submitData.previosButton) submitData.previosButton = "Previous";
          if (!submitData.nextButton) submitData.nextButton = "Next";
        }

        const submissionData: any = {
          data: submitData,
          updateHandle: settings.handle !== form.handle,
        };

        // Only include pageId if form already exists
        if (form.id) {
          submissionData.pageId = form.pageId;
        }

        // Only include translations if we have selected languages and dirty state

        const translationPayload = {
          language: selectedLanguages || [],
          translations: translationsState || {},
        };

        submissionData.translations = JSON.stringify(translationPayload);

        submit(submissionData, {
          method: "POST",
          encType: "application/json",
        });
        // setOriginalSelectedLanguages(selectedLanguages);
        // setOriginalTranslationsState(translationsState);
      }

      return { status: "success" };
    },
  });

  const autoTagRef = useRef(form.autoTag);
  useEffect(() => {
    autoTagRef.current = settings.autoTag.value;
  }, [settings.autoTag.value]);

  useEffect(() => {
    setOriginalTranslationsState(translationsState);
    setOriginalSelectedLanguages(selectedLanguages);
  }, []);

  const onDragEnd = (data: any) => {
    const { draggableId, source, destination } = data;
    const initOptions = [
      {
        value: "Option 1",
        highlight: true,
      },
      {
        value: "Option 2",
        highlight: false,
      },
      {
        value: "Option 3",
        highlight: false,
      },
    ];
    if (source && destination) {
      if (source.droppableId === "controls_droppable") {
        const newQuestion: any = {
          type: draggableId,
          id: generateUniqueId(),
          // Assign step based on current step for multi-step forms
          step: form.template === "multi-step" ? currentStep : undefined,
        };
        switch (draggableId) {
          case "textResponse":
            newQuestion.config = {
              label: "Text response",
              description: "",
              validate: "none",
              errorMessage: "",
              required: false,
              placeholder: "",
              saveAs: "note",
              columnWidth: "100",
              hideLabel: false,
            };
            break;
          case "paragraph":
            newQuestion.config = {
              label: "Paragraph",
              description: "",
              placeholder: "",
              multiline: 4,
              saveAs: "note",
              required: false,
              columnWidth: "100",
              hideLabel: false,
            };
            break;
          case "multipleChoice":
            newQuestion.config = {
              label: "Multiple choice",
              description: "",
              errorMessage: "You must choice at least one option",
              options: initOptions,
              required: false,
              saveAs: "note",
              columnWidth: "100",
              hideLabel: false,
            };
            break;
          case "checkbox":
            newQuestion.config = {
              label: "Checkbox",
              description: "",
              errorMessage: "You must choice at least one option",
              options: initOptions,
              required: false,
              saveAs: "note",
              columnWidth: "100",
              hideLabel: false,
            };
            break;

          case "dropdown":
            newQuestion.config = {
              label: "Dropdown",
              description: "",
              options: initOptions,
              required: false,
              dropType: "custom",
              columnWidth: "100",
              hideLabel: false,
            };
            break;

          case "fileUpload":
            newQuestion.config = {
              label: "File",
              description: "",
              required: false,
              saveAs: "note",
              allowMultipleFiles: false,
              columnWidth: "100",
              hideLabel: false,
            };
            break;

          case "termAndCondition":
            newQuestion.config = {
              label: "I have read and agreed with the Terms and Conditions",
              description: "",
              errorMessage: "You must agree with the Terms and Conditions",
              options: initOptions,
              required: true,
              saveAs: "note",
              checkedByDefault: false,
              columnWidth: "100",
              hideLabel: false,
            };
            break;
        }

        // For multi-step forms, calculate correct insertion index based on step
        if (form.template === "multi-step" && currentStep > 1) {
          // Calculate the correct insertion index based on destination and current step
          const currentQuestions = questions.value;
          const step1Questions = currentQuestions.filter(
            (q: any) => (q.step || 1) === 1,
          );

          // Find questions that belong to the current step
          const currentStepQuestions = currentQuestions.filter(
            (q: any) => (q.step || 1) === currentStep,
          );

          // Calculate insert index: after step 1 questions + destination index within current step
          const insertIndex =
            step1Questions.length +
            Math.min(destination.index, currentStepQuestions.length);

          addQuestion(newQuestion, insertIndex);
        } else {
          // For step 1 or basic forms, use destination index
          addQuestion(newQuestion, destination.index);
        }

        editingQuestionId.onChange(newQuestion.id);
      }
      if (source.droppableId === "form_droppable") {
        if (source.index !== destination.index) {
          questions.moveItem(source.index, destination.index);
        }
      }
    }
  };

  const addQuestion = (question: Question, index?: number) => {
    const length = questions.value.length;
    questions.addItem(question);
    if (index !== undefined) {
      questions.moveItem(length, index);
    }
  };

  useEffect(() => {
    if (actionData?.success) {
      // Show toast for form save success
      if (actionData.translationError) {
        shopify.toast.show("Form saved, but translation save failed", {
          isError: true,
        });
      } else if (selectedLanguages.length > 0) {
        shopify.toast.show("Form and translations saved successfully");
      } else {
        shopify.toast.show("Form saved successfully");
      }

      setIsDirtyTranslation(false);
      shopify.saveBar.hide(SAVE_BAR_ID).then(() => {
        navigate("/app/registration/forms");
      });
    }
    if (actionData?.ec === 701) {
      settings.handle.setError("Registration Form URL has already been taken");
      selectedTab.onChange(1);
      editingQuestionId.onChange(undefined);
      setIsFormTitleSelected(false);
    }
    if (actionData?.success === false) {
      if (actionData.error && actionData.error.includes("translation")) {
        shopify.toast.show("Failed to save translations", { isError: true });
      } else {
        shopify.toast.show("Something went wrong", { isError: true });
      }
    }

    // eslint-disable-next-line
  }, [actionData, navigate]);

  useEffect(() => {
    if (settings.customerTag.error || settings.handle.error) {
      selectedTab.onChange(1);
      editingQuestionId.onChange(undefined);
      setIsFormTitleSelected(false);
    }
    // eslint-disable-next-line
  }, [formErrors]);

  const renderSecondaryActionsStatus = () => {
    return form.status ? "Deactivate" : "Active";
  };

  const handleToggleStatus = () => {
    if (!form.id) return;
    const value = renderSecondaryActionsStatus() === "Active" ? true : false;
    if (actionData?.data?.error === "LIMIT_SUBSCRIPTION_REACHED") {
      setReachBanner(true);
    }
    submit(
      {
        action: "update",
        data: {
          id: form.id,
          status: value,
        },
      },
      {
        method: "POST",
        encType: "application/json",
      },
    );
  };

  const [reachBanner, setReachBanner] = useState(true);
  return (
    <Page
      title="Form builder"
      backAction={{
        content: "Registration",
        onAction: async () => {
          await shopify.saveBar.leaveConfirmation();
          navigate("/app/registration/forms");
        },
      }}
      secondaryActions={
        form.id && (
          <Button
            onClick={handleToggleStatus}
            loading={navigation.state !== "idle"}
          >
            {renderSecondaryActionsStatus()}
          </Button>
        )
      }
    >
      <SaveBar
        open={(dirty || !form.id || isDirtyTranslation) && !isShowingGuideline}
        id={SAVE_BAR_ID}
      >
        <button
          variant="primary"
          onClick={submitForm}
          loading={navigation.state !== "idle" ? "true" : undefined}
        ></button>
        <button
          onClick={() => {
            if (!form.id) return navigate("/app/registration/forms");
            reset();
            submitErrors.onChange([]);
            selectedTab.onChange(0);
            editingQuestionId.onChange(undefined);
            setIsFormTitleSelected(false);
            // Reset translation state when discarding changes
            if (originalTranslationsState) {
              setTranslationsState(originalTranslationsState);
            }
            // Always restore selected languages to original state
            setSelectedLanguages([...originalSelectedLanguages]);
            setIsDirtyTranslation(false);
            setActiveLanguage("Default");
          }}
          disabled={navigation.state !== "idle"}
        ></button>
      </SaveBar>

      <Box paddingBlockEnd={"1200"}>
        <Layout>
          {submitErrors.value?.length > 0 && (
            <Layout.Section>
              <Banner
                title="Before you can save, this change needs to be made:"
                tone="critical"
              >
                <List>
                  {submitErrors.value.map((error, index) => (
                    <List.Item key={index}>{error}</List.Item>
                  ))}
                </List>
              </Banner>
            </Layout.Section>
          )}

          <DragDropContext onDragEnd={onDragEnd}>
            {reachBanner &&
              actionData?.data?.error === "LIMIT_SUBSCRIPTION_REACHED" && (
                <Layout.Section>
                  <Banner
                    onDismiss={() => setReachBanner(false)}
                    icon={AlertTriangleIcon}
                    tone="warning"
                  >
                    <BlockStack gap="200">
                      <Text as="p" variant="bodyMd">
                        You have reached the maximum number of active
                        Registration form on your plan (1/1)
                      </Text>

                      <InlineStack align="start">
                        <Button
                          variant="secondary"
                          onClick={() => {
                            navigate("/app/app-plan");
                          }}
                          loading={
                            navigation.location?.pathname === "/app/app-plan"
                          }
                        >
                          Upgrade plan
                        </Button>
                      </InlineStack>
                    </BlockStack>
                  </Banner>
                </Layout.Section>
              )}

            <Layout.Section>
              {/* Language Translation Tabs - Spanning full width */}
              <Box paddingBlockEnd="400">
                <InlineStack gap="200">
                  <TabButton
                    label="Default"
                    onChangeTab={() => setActiveLanguage("Default")}
                    active={activeLanguage === "Default"}
                  />
                  {selectedLanguages?.map((lang, index) => (
                    <TabButton
                      key={index}
                      label={
                        isTranslating && translatingLanguage === lang
                          ? `${String(lang).toUpperCase()} (Translating...)`
                          : String(lang).toUpperCase()
                      }
                      onChangeTab={() => {
                        setActiveLanguage(lang);
                      }}
                      active={activeLanguage === lang}
                    />
                  ))}
                  <PopoverCustom
                    setActiveLanguage={setActiveLanguage}
                    locales={shopLocales}
                    openPopover={openPopover}
                    setOpenPopover={setOpenPopover}
                    selectedLanguages={selectedLanguages}
                    onChangeSelectedLanguages={async (langs) => {
                      await handleSelectedLanguagesChange(langs);
                      setOpenPopover(false);
                    }}
                    storeName={shop}
                  />
                </InlineStack>
              </Box>

              {/* Translation Note */}
              {activeLanguage !== "Default" && (
                <Box paddingBlockEnd="400">
                  <Banner tone="info">
                    <Text as="p" variant="bodyMd">
                      You are editing the {activeLanguage.toUpperCase()}{" "}
                      translation. Form structure changes (adding/removing
                      questions or options) can only be made in the Default
                      language. You can edit the text content in the sidebar and
                      see the preview on the right.
                    </Text>
                  </Banner>
                </Box>
              )}

              {/* Loading indicator */}
              {isTranslating && (
                <Box paddingBlockEnd="400">
                  <InlineStack align="center" gap="200">
                    <Spinner
                      accessibilityLabel="Translating content"
                      size="small"
                    />
                    <Text as="span">
                      Translating to {translatingLanguage.toUpperCase()}...
                    </Text>
                  </InlineStack>
                </Box>
              )}

              <Box paddingBlockEnd="400">
                <InlineGrid
                  columns={{ xs: 1, sm: 1, md: 1, lg: "1fr 600px" }}
                  gap="400"
                >
                  <Box>
                    <LeftSide
                      selectedTab={selectedTab}
                      editingQuestionId={editingQuestionId}
                      questions={createTranslatedQuestions()}
                      settings={{
                        ...settings,
                        ctaButton: createTranslatedField(
                          settings.ctaButton,
                          "formTexts.ctaButton",
                        ),
                        previosButton:
                          form.template === "multi-step"
                            ? createTranslatedField(
                                settings.previosButton,
                                "formTexts.previosButton",
                                "Previous",
                              )
                            : settings.previosButton,
                        nextButton:
                          form.template === "multi-step"
                            ? createTranslatedField(
                                settings.nextButton,
                                "formTexts.nextButton",
                                "Next",
                              )
                            : settings.nextButton,
                        submitMessage: createTranslatedField(
                          settings.submitMessage,
                          "formTexts.submitMessage",
                        ),
                      }}
                      appearanceSettings={appearanceSettings}
                      formId={form.id}
                      shop={shop}
                      template={form.template}
                      isFormTitleSelected={isFormTitleSelected}
                      setIsFormTitleSelected={setIsFormTitleSelected}
                      title={createTranslatedField(
                        settings.title,
                        "formTexts.title",
                      )}
                      subTitle={createTranslatedField(
                        settings.subTitle,
                        "formTexts.subTitle",
                        "",
                      )}
                      isTranslationMode={activeLanguage !== "Default"}
                    />
                  </Box>

                  <Box>
                    <RightSide
                      selectedTab={selectedTab}
                      questions={createTranslatedQuestions()}
                      editingQuestionId={editingQuestionId}
                      addQuestion={addQuestion}
                      ctaButton={
                        createTranslatedField(
                          settings.ctaButton,
                          "formTexts.ctaButton",
                        ).value
                      }
                      formName={settings.formName}
                      setShowCondition={showCondition.onChange}
                      title={createTranslatedField(
                        settings.title,
                        "formTexts.title",
                      )}
                      subTitle={createTranslatedField(
                        settings.subTitle,
                        "formTexts.subTitle",
                        "",
                      )}
                      currentStep={currentStep}
                      template={form.template}
                      onStepChange={setCurrentStep}
                      isFormTitleSelected={isFormTitleSelected}
                      onFormTitleClick={() => {
                        setIsFormTitleSelected(true);
                        editingQuestionId.onChange(undefined);
                      }}
                      previosButton={
                        form.template === "multi-step"
                          ? createTranslatedField(
                              settings.previosButton,
                              "formTexts.previosButton",
                              "Previous",
                            )
                          : undefined
                      }
                      nextButton={
                        form.template === "multi-step"
                          ? createTranslatedField(
                              settings.nextButton,
                              "formTexts.nextButton",
                              "Next",
                            )
                          : undefined
                      }
                      appearanceSettings={appearanceSettings}
                      isTranslationMode={activeLanguage !== "Default"}
                    />
                  </Box>
                </InlineGrid>
              </Box>
            </Layout.Section>
          </DragDropContext>
        </Layout>

        {showCondition.value && (
          <ConditionalModal
            questions={questions}
            rules={rules}
            setShowCondition={showCondition.onChange}
          />
        )}

        <GuidelineFormBuilder
          selectedTab={selectedTab}
          onGuidelineChange={setIsShowingGuideline}
          isFirstForm={!isFirstForm}
        />
      </Box>
    </Page>
  );
}
