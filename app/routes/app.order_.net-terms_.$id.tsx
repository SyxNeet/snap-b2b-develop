import { DragDropContext } from "@hello-pangea/dnd";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  useActionData,
  useLoaderData,
  useNavigate,
  useNavigation,
  useSubmit,
} from "@remix-run/react";
import { SaveBar } from "@shopify/app-bridge-react";
import {
  Badge,
  Banner,
  Box,
  Card,
  InlineGrid,
  InlineStack,
  Layout,
  Page,
  Spinner,
  Tabs,
  Text,
} from "@shopify/polaris";
import React, { useEffect, useState, useMemo } from "react";
import { type FieldErrors, FormProvider, useForm } from "react-hook-form";
import { action } from "~/domains/net-term/action.server";
import NetTermCustomTab from "~/domains/net-term/components/NetTermCustomTab";
import NetTermFormTab from "~/domains/net-term/components/NetTermFormTab";
import { NetTermPreview } from "~/domains/net-term/components/NetTermPreview";
import NetTermSettingsTab from "~/domains/net-term/components/NetTermSettingsTab";
import { loader } from "~/domains/net-term/loader.server";
import { fullNetTermSchema, type NetTermInput } from "~/domains/net-term/types";
import {
  createFormItem,
  createNetTermDefaultValues,
} from "~/domains/net-term/utils";
import { SAVE_BAR_ID } from "~/utils/constants";
import { translateTextWithPlaceholders } from "~/utils/translation-helper";
import { compareObject } from "~/lib/utils";
import TabButton from "~/routes/app.translation/components/TabButton";
import { PopoverCustom } from "~/routes/app.translation/components/PopoverCustom";

// Type definitions (moved from domains/net-term/types.ts for this specific route)
export type NetTermTranslationValues = {
  name: string;
  formName: string;
  formFields: any[];

  isDifferent?: boolean;
};

export type NetTermTranslationsState = Record<string, NetTermTranslationValues>;

// New unified state that contains all language data including current edits
export type AllLanguagesState = Record<
  string,
  NetTermTranslationValues & {
    snapShot?: string;
  }
>;

export { action, loader };

export default function NetTermSettingsPage() {
  const navigate = useNavigate();
  const navigation = useNavigation();
  const submit = useSubmit();
  const loaderData = useLoaderData<typeof loader>() as any;
  const actionData = useActionData<typeof action>() as any;

  // Translation state
  const [activeLanguage, setActiveLanguage] = useState<string>("Default");
  const [openPopover, setOpenPopover] = useState(false);
  const [isTranslating, setIsTranslating] = useState<boolean>(false);
  const [translatingLanguage, setTranslatingLanguage] = useState<string>("");
  const [isDirtyTranslation, setIsDirtyTranslation] = useState<boolean>(false);
  const [originalTranslationsState, setOriginalTranslationsState] =
    useState<AllLanguagesState | null>(null);
  const [originalSelectedLanguages, setOriginalSelectedLanguages] = useState<
    string[]
  >([]);

  // Helper function to get initial selected languages
  const getInitialSelectedLanguages = () => {
    if (
      !loaderData.netTermTranslationData ||
      !loaderData.netTermTranslationData.language
    )
      return [];

    // Handle data from TranslationData table
    const languageData = loaderData.netTermTranslationData.language || [];

    if (Array.isArray(languageData)) {
      return languageData
        .filter((lang): lang is string => typeof lang === "string")
        .filter((lang) =>
          loaderData.shopLocales?.some(
            (shopLocale: any) => shopLocale.locale === lang,
          ),
        );
    }
    return [];
  };

  // Debug shopLocales data

  // Memoize serializeDefault to avoid recreation on every render

  // Translation state management
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(() =>
    getInitialSelectedLanguages(),
  );

  // Unified state containing all language data including current edits
  const [allLanguagesState, setAllLanguagesState] = useState<AllLanguagesState>(
    () => {
      const start: AllLanguagesState = {};

      // Handle data from TranslationData table first
      if (loaderData.netTermTranslationData?.translations) {
        const existingTranslations =
          loaderData.netTermTranslationData.translations;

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
                ...(translation as NetTermTranslationValues),
              };
            }
          });
        }
      }
      const existingLanguages = Object.keys(
        loaderData.netTermTranslationData?.translations || ({} as any),
      );
      const unpublishedLanguages = existingLanguages.filter(
        (locale) =>
          !loaderData.shopLocales?.some((shopLocale: any) => {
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
      const defaultData: NetTermTranslationValues & {
        applyNetTermWithinOption: string;
      } = {
        name: (loaderData as any).netTerm?.name || "",
        formName: (loaderData as any).netTerm?.formName || "",
        formFields: (loaderData as any).netTerm?.formFields || [],
        applyNetTermWithinOption:
          (loaderData as any).netTerm?.applyNetTermWithinOption || "",

      };

      start.Default = {
        ...defaultData,
      };

      // Sync existing translations' snapshots with current default
      if (loaderData.netTermTranslationData?.translations as any) {
        Object.keys(start as any).forEach((lang) => {
          if (lang !== "Default" && start[lang]) {
            start[lang] = {
              ...start[lang],
            };
          }
        });
      }

      return start;
    },
  );

  useEffect(() => {
    setOriginalTranslationsState(allLanguagesState);
    setOriginalSelectedLanguages(selectedLanguages);
  }, []);

  const getTranslateByLanguage = async (
    targetLanguage: string,
    defaultValue: NetTermTranslationValues & {
      applyNetTermWithinOption: string;
    },
  ) => {
    try {
      if (!targetLanguage || targetLanguage === "Default") {
        return null;
      }

      setIsTranslating(true);
      setTranslatingLanguage(targetLanguage);

      // Translate form texts
      const formTextPromises = [
        translateTextWithPlaceholders(defaultValue.name, targetLanguage),
        translateTextWithPlaceholders(defaultValue.formName, targetLanguage),
      ];

      const [name, formName] = await Promise.all(formTextPromises);

      // Translate form fields (run per-field translations concurrently)
      const translatedFormFields = await Promise.all(
        defaultValue.formFields.map(async (field) => {
          const translatedField: any = { ...field };

          const topLevelPromises: Promise<any>[] = [];
          const configPromises: Promise<any>[] = [];

          if (field.label) {
            topLevelPromises.push(
              translateTextWithPlaceholders(field.label, targetLanguage).then(
                (v) => (translatedField.label = v),
              ),
            );
          }
          if (field.description) {
            topLevelPromises.push(
              translateTextWithPlaceholders(
                field.description,
                targetLanguage,
              ).then((v) => (translatedField.description = v)),
            );
          }

          // errorMessage (top-level)
          if (field.errorMessage) {
            topLevelPromises.push(
              translateTextWithPlaceholders(
                field.errorMessage,
                targetLanguage,
              ).then((v) => (translatedField.errorMessage = v)),
            );
          } else {
            topLevelPromises.push(
              translateTextWithPlaceholders(
                `${field.label} is required`,
                targetLanguage,
              ).then((v) => (translatedField.errorMessage = v)),
            );
          }

          if (field.placeholder) {
            topLevelPromises.push(
              translateTextWithPlaceholders(
                field.placeholder,
                targetLanguage,
              ).then((v) => (translatedField.placeholder = v)),
            );
          }

          // config translations
          if (field.config?.label) {
            configPromises.push(
              translateTextWithPlaceholders(
                field.config.label,
                targetLanguage,
              ).then((v) => {
                translatedField.config = {
                  ...translatedField.config,
                  label: v,
                };
              }),
            );
          }
          if (field.config?.description) {
            configPromises.push(
              translateTextWithPlaceholders(
                field.config.description,
                targetLanguage,
              ).then((v) => {
                translatedField.config = {
                  ...translatedField.config,
                  description: v,
                };
              }),
            );
          }
          if (field.config?.errorMessage) {
            configPromises.push(
              translateTextWithPlaceholders(
                field.config.errorMessage,
                targetLanguage,
              ).then((v) => {
                translatedField.config = {
                  ...translatedField.config,
                  errorMessage: v,
                };
              }),
            );
          }
          if (field.config?.placeholder) {
            configPromises.push(
              translateTextWithPlaceholders(
                field.config.placeholder,
                targetLanguage,
              ).then((v) => {
                translatedField.config = {
                  ...translatedField.config,
                  placeholder: v,
                };
              }),
            );
          }


          // options translations
          const optionsPromise = (async () => {
            if (field.options && Array.isArray(field.options)) {
              const optionTranslations = await Promise.all(
                field.options.map(async (option: any) => {
                  const translatedOption: any = { ...option };
                  const tasks: Promise<any>[] = [];
                  if (option.value) {

                      translatedOption.label = tasks.push(
                        translateTextWithPlaceholders(
                          option.value,
                          targetLanguage,
                        ).then((v) => (translatedOption.label = v)),
                      );;
                  }
                  // if (option.label) {
                  //   tasks.push(
                  //     translateTextWithPlaceholders(
                  //       option.label,
                  //       targetLanguage,
                  //     ).then((v) => (translatedOption.label = v)),
                  //   );
                  // }

                  await Promise.all(tasks);
                  // if (!option.label && option.value) {
                  //   translatedOption.label = translatedOption.value;
                  // }
                  return translatedOption;
                }),
              );
              translatedField.options = optionTranslations;
            }
          })();

          await Promise.all([
            Promise.all(topLevelPromises),
            Promise.all(configPromises),
            optionsPromise,
          ]);

          return translatedField;
        }),
      );

      // Translate common formTexts concurrently
      const [
        errorMessageRequired,
        errorMessagePassword,
        maxSizePerFileErrorMessage,
        totalSizeErrorMessage,
        clickToUploadMessage,
        errorEmailMessage,
        dueDate,
      ] = await Promise.all([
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
        translateTextWithPlaceholders(
          "Please enter a valid email address",
          targetLanguage,
        ),
        translateTextWithPlaceholders(
          defaultValue.applyNetTermWithinOption == "DUE_ON_RECEIPT"
            ? "receipt"
            : defaultValue.applyNetTermWithinOption == "DUE_ON_FULFILLMENT"
              ? "fulfillment"
              : "",
          targetLanguage,
        ),
      ]);

      const translatedData = {
        formTexts: {
          errorMessageRequired,
          errorMessagePassword,
          maxSizePerFileErrorMessage,
          totalSizeErrorMessage,
          clickToUploadMessage,
          errorEmailMessage,
          dueDate,

        },
        name,
        formName,
        formFields: translatedFormFields,
        snapShot: JSON.stringify({
          formName: defaultValue.formName,
          formFields: defaultValue.formFields,
          applyNetTermWithinOption: defaultValue.applyNetTermWithinOption,
        }),
      };

      return {
        ...translatedData,
      };
    } catch (error) {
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

    // Save original state if this is the first change
    setIsDirtyTranslation(true);

    const newlyAdded = langs.filter(
      (l) => l !== "Default" && !prev.includes(l),
    );

    if (newlyAdded.length > 0) {
      // Ensure Default translation state exists
      const currentData = getValues();

      for (const lang of newlyAdded) {
        const result = await getTranslateByLanguage(lang, currentData);
        if (result) {
          // Set language data with the new translated result
          setAllLanguagesState((prev) => ({
            ...prev,
            [lang]: {
              ...result,
              snapShot: JSON.stringify({
                formName: currentData.formName,
                formFields: currentData.formFields,
                applyNetTermWithinOption: currentData.applyNetTermWithinOption,
              }),
            },
          }));

          // Mark as dirty since we added new translation
          setIsDirtyTranslation(true);
        }
      }
    }
  };

  // Initialize form first to avoid hoisting issues
  const netTermMethods = useForm<NetTermInput>({
    defaultValues: createNetTermDefaultValues(
      (loaderData as any).netTerm,
      loaderData.merchant?.netTermSettingCount ?? 0,
    ),
    resolver: zodResolver(fullNetTermSchema),
    shouldUnregister: false,
    mode: "onSubmit",
  });



  const {
    formState: { isDirty },
    reset,
    handleSubmit,
    setValue,
    getValues,
    setError,
  } = netTermMethods;

  // Get translated form fields for current language (similar to registration form's createTranslatedQuestions)
  const translatedFormFields = useMemo(() => {
    if (activeLanguage === "Default") {
      return getValues("formFields");
    }

    // Get the base translation fields
    const baseTranslationFields =
      allLanguagesState[activeLanguage]?.formFields || getValues("formFields");

    // Return the translated fields as they are stored in allLanguagesState
    return baseTranslationFields;
  }, [activeLanguage, allLanguagesState, getValues("formFields")]);

  // Get translated form data for current language (for preview)
  const translatedFormData = useMemo(() => {
    if (activeLanguage === "Default") {
      return {
        name: getValues("name"),
        formName: getValues("formName"),
        formFields: getValues("formFields"),
      };
    }

    const languageData = allLanguagesState[activeLanguage];
    if (!languageData) {
      return {
        name: getValues("name"),
        formName: getValues("formName"),
        formFields: getValues("formFields"),
      };
    }

    // Check if there are current edits for form-level fields
    const formNameEdit = allLanguagesState[activeLanguage]?.formName;
    const nameEdit = allLanguagesState[activeLanguage]?.name;

    return {
      name: nameEdit || languageData.name || getValues("name"),
      formName: formNameEdit || languageData.formName || getValues("formName"),
      formFields: languageData.formFields || getValues("formFields"),
    };
  }, [
    activeLanguage,
    allLanguagesState,
    getValues("name"),
    getValues("formName"),
    translatedFormFields,
  ]);

  // Reset dirty flag when switching languages
  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      if (activeLanguage === "Default") return;

      const currentLanguage = allLanguagesState[activeLanguage];
      const currentData = getValues();


      const isTheSame = compareObject(
        JSON.parse(currentLanguage?.snapShot || "{}"),
        {
          formFields: currentData.formFields,
          formName: currentData.formName,
          applyNetTermWithinOption: currentData.applyNetTermWithinOption,
        },
      );


      if (!isTheSame) {
        const result = await getTranslateByLanguage(
          activeLanguage,
          currentData,
        );
        if (!cancelled && result) {
          // Set language data with the new translated result
          setAllLanguagesState((prev) => ({
            ...prev,
            [activeLanguage]: {
              ...result,
              snapShot: JSON.stringify({
                formName: currentData.formName,
                formFields: currentData.formFields,
                applyNetTermWithinOption: currentData.applyNetTermWithinOption,
              }),
            },
          }));
          setIsDirtyTranslation(true);
        }
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [activeLanguage]);

  // Debug log to track currentLanguageData changes - only log when necessary

  const onValid = async (data: NetTermInput) => {
    try {
      // Ensure Default translation state is synced with current form data before saving
      if (activeLanguage === "Default") {
        const currentFormData = {
          name: data.name,
          formName: data.formName,
          formFields: data.formFields,
        };

        setAllLanguagesState((prev) => ({
          ...prev,
          Default: {
            ...currentFormData,
          },
        }));
      }

      // Prepare submission data
      const submissionData: any = {
        data,
        id:
          loaderData.action === "update"
            ? (loaderData as any).netTerm?.id
            : "new",
        translations: JSON.stringify({
          language: selectedLanguages,
          translations: Object.fromEntries(
            Object.entries(allLanguagesState).filter(([lang]) =>
              selectedLanguages.includes(lang),
            ),
          ),
        }),
      };

      // return;

      submit(submissionData, {
        method: "POST",
        encType: "application/json",
      });
    } catch (error) {
      shopify.toast.show("An error occurred while saving. Please try again.", {
        isError: true,
      });
    }
  };

  const onInvalid = (errors: FieldErrors<NetTermInput>) => {
    setCurrentStep(1);
    setSelectedTab(0);

    // Show toast for validation errors
    const errorCount = Object.keys(errors).length;
    if (errorCount > 0) {
      shopify.toast.show(
        `Please fix ${errorCount} validation error${errorCount > 1 ? "s" : ""} before saving.`,
        { isError: true },
      );
    }
  };

  const [selectedTab, setSelectedTab] = React.useState(0);
  const [selectedElement, setSelectedElement] = useState<any | null>(null);
  const [currentStep, setCurrentStep] = useState(1); // 1: tabs, 2: custom config
  const [isFormTitleSelected, setIsFormTitleSelected] = useState(false);

  // Auto-switch tab when entering/leaving translation mode
  useEffect(() => {
    const isTranslationMode = activeLanguage !== "Default";

    // If exiting translation mode (switching back to Default), reset selectedElement to original data
    if (!isTranslationMode && selectedElement) {
      // Use allLanguagesState.Default which should contain original data
      const originalElement = allLanguagesState.Default?.formFields?.find(
        (field: any) => field.id === selectedElement.id,
      );
      if (originalElement) {
        setSelectedElement(originalElement);
      }
    }

    // If entering translation mode, update selectedElement to show translated version
    if (isTranslationMode && selectedElement) {
      const translatedElement = allLanguagesState[
        activeLanguage
      ]?.formFields?.find((field: any) => field.id === selectedElement.id);
      if (translatedElement) {
        setSelectedElement(translatedElement);
      }
    }

    // If entering translation mode and currently on Form tab (index 1), switch to Settings tab (index 0)
    if (isTranslationMode && selectedTab === 1) {
      setSelectedTab(0);
    }

  }, [activeLanguage, selectedTab, selectedElement?.id, allLanguagesState]);

  const tabs = [
    { id: "settings", content: "Settings", panelID: "settings-panel" },
    ...(activeLanguage === "Default"
      ? [{ id: "form", content: "Form", panelID: "form-panel" }]
      : []),
  ];

  const getElementByType = (draggableId: string) => {
    const netTermControls = [
      { id: "text-response", type: "textResponse", title: "Text response" },
      { id: "paragraph", type: "paragraph", title: "Paragraph" },
      {
        id: "multiple-choice",
        type: "multipleChoice",
        title: "Multiple choice",
      },
      { id: "checkbox", type: "checkbox", title: "Checkbox" },
      {
        id: "terms-conditions",
        type: "termAndCondition",
        title: "Terms and Conditions",
      },
      { id: "dropdown", type: "dropdown", title: "Dropdown" },
      { id: "file-upload", type: "fileUpload", title: "File upload" },
    ];
    return netTermControls.find((control) => control.id === draggableId);
  };

  const handleDefaultDragEnd = (result: any) => {
    if (!result.destination) return;
    const { source, destination } = result;

    // If dragging from controls to preview
    if (
      source.droppableId === "netterm_controls" &&
      destination.droppableId === "netterm_preview"
    ) {
      const draggedElement = getElementByType(result.draggableId);
      if (draggedElement) {
        const newFormItem = createFormItem(draggedElement.id);
        const currentFormItems = getValues("formFields");
        const updatedElements = [...currentFormItems];
        updatedElements.splice(destination.index, 0, newFormItem as any);
        setValue("formFields", updatedElements as any[], { shouldDirty: true });
        setSelectedElement(newFormItem);
        setCurrentStep(2);
      }
    }

    // If reordering within preview
    if (
      source.droppableId === "netterm_preview" &&
      destination.droppableId === "netterm_preview"
    ) {
      const currentElements = getValues("formFields");
      const [reorderedElement] = currentElements.splice(source.index, 1);
      currentElements.splice(destination.index, 0, reorderedElement);
      setValue("formFields", currentElements, { shouldDirty: true });
    }
  };

  const handleTranslationDragEnd = (result: any) => {
    if (!result.destination) return;
    const { source, destination } = result;

    // If dragging from controls to preview
    if (
      source.droppableId === "netterm_controls" &&
      destination.droppableId === "netterm_preview"
    ) {
      const draggedElement = getElementByType(result.draggableId);
      if (draggedElement) {
        const newFormItem = createFormItem(draggedElement.id);
        setSelectedElement(newFormItem);
        setCurrentStep(2);
      }
    }

    // If reordering within preview
    if (
      source.droppableId === "netterm_preview" &&
      destination.droppableId === "netterm_preview"
    ) {
      const currentElements = translatedFormFields;
      const [reorderedElement] = currentElements.splice(source.index, 1);
      currentElements.splice(destination.index, 0, reorderedElement);

      // Update via updateTranslatedLanguage to maintain consistency
    }
  };

  const handleDragEnd = (result: any) => {
    if (activeLanguage === "Default") {
      handleDefaultDragEnd(result);
    } else {
      handleTranslationDragEnd(result);
    }
  };

  const handleDefaultElementClick = (element: any) => {
    setSelectedElement(element);
    setCurrentStep(2);
    setIsFormTitleSelected(false);
  };

  const handleTranslationElementClick = (element: any) => {
    // In translation language, find the corresponding translated element with edits
    const translatedElement = allLanguagesState[
      activeLanguage
    ]?.formFields?.find((field: any) => field.id === element.id);
    // Use the translated element if available, otherwise fall back to original
    setSelectedElement(translatedElement || element);
    setCurrentStep(2);
    setIsFormTitleSelected(false);
  };

  const handleElementClick = (element: any) => {
    if (activeLanguage === "Default") {
      handleDefaultElementClick(element);
    } else {
      handleTranslationElementClick(element);
    }
  };

  const handleDefaultFormTitleClick = () => {
    setIsFormTitleSelected(true);
    setSelectedElement(null);
    setCurrentStep(2);
  };

  const handleTranslationFormTitleClick = () => {
    setIsFormTitleSelected(true);
    setSelectedElement(null);
    setCurrentStep(2);
  };

  const handleFormTitleClick = () => {
    if (activeLanguage === "Default") {
      handleDefaultFormTitleClick();
    } else {
      handleTranslationFormTitleClick();
    }
  };

  // Separate handlers for different modes - easier to debug and maintain

  const handleDefaultElementUpdate = (updatedElement: any) => {
    if (typeof updatedElement === "string") {
      // This is a form title update
      setValue("formName", updatedElement, { shouldDirty: true });
    } else {
      // This is a field update
      const currentElements = getValues("formFields");
      const updatedElements = currentElements.map((element) =>
        element.id === updatedElement.id ? updatedElement : element,
      );
      setValue("formFields", updatedElements, { shouldDirty: true });
    }
    setSelectedElement(updatedElement);
  };

  // Handle updates while editing a translation language (non-Default)
  const handleElementTranslateUpdate = (updated: any) => {
    // Guard: only apply in translation mode
    if (activeLanguage === "Default") {
      handleDefaultElementUpdate(updated);
      return;
    }

    setAllLanguagesState((prev) => {
      const currentDefault = getValues();
      const defaultSnapshot = JSON.stringify({
        formName: currentDefault.formName,
        formFields: currentDefault.formFields,
        applyNetTermWithinOption: currentDefault.applyNetTermWithinOption,
      });

      const existingLanguageState = prev[activeLanguage] || {
        name: prev.Default?.name ?? currentDefault.name,
        formName: prev.Default?.formName ?? currentDefault.formName,
        formFields: prev.Default?.formFields ?? currentDefault.formFields,
      };

      // Update form title for current language
      if (typeof updated === "string") {
        return {
          ...prev,
          [activeLanguage]: {
            ...existingLanguageState,
            formName: updated,
            snapShot: defaultSnapshot,
          },
        } as AllLanguagesState;
      }

      // Update a specific field by id for current language
      if (updated && updated.id) {
        const mergeOptions = (
          existingOpts: any[] = [],
          incomingOpts: any[] = [],
        ) => {
          const maxLen = Math.max(existingOpts.length, incomingOpts.length);
          const merged: any[] = [];
          for (let i = 0; i < maxLen; i++) {
            const ex = existingOpts[i];
            const inc = incomingOpts[i];
            if (ex && inc) {
              // Preserve translated label if incoming doesn't provide one
              const next = { ...ex, ...inc };
              if (inc && inc.label == null && ex.label != null) {
                next.label = ex.label;
              }
              merged.push(next);
            } else if (inc) {
              merged.push({ ...inc });
            } else if (ex) {
              merged.push({ ...ex });
            }
          }
          return merged;
        };

        const mergeTranslatedElement = (
          existingEl: any | undefined,
          incomingEl: any,
        ) => {
          if (!existingEl) return { ...incomingEl };
          const result: any = { ...existingEl };
          Object.keys(incomingEl).forEach((k) => {
            if (k === "options" && Array.isArray(incomingEl.options)) {
              result.options = mergeOptions(
                existingEl.options || [],
                incomingEl.options || [],
              );
            } else if (incomingEl[k] !== undefined) {
              result[k] = incomingEl[k];
            }
          });
          return result;
        };

        const languageFields = Array.isArray(existingLanguageState.formFields)
          ? existingLanguageState.formFields
          : [];

        const defaultFields = Array.isArray(currentDefault.formFields)
          ? currentDefault.formFields
          : [];

        const indexInLang = languageFields.findIndex(
          (f: any) => f.id === updated.id,
        );

        let newFields: any[] = [];

        if (indexInLang === -1) {
          // Align with Default order without creating sparse arrays and without overwriting other translations
          const byId = (arr: any[]) => new Map(arr.map((f: any) => [f.id, f]));
          const langById = byId(languageFields);

          newFields = defaultFields
            .map((defField: any, idx: number) => {
              if (defField.id === updated.id) {
                const existingTranslated = langById.get(defField.id);
                return mergeTranslatedElement(existingTranslated, updated);
              }
              const existingTranslated = langById.get(defField.id);
              return existingTranslated ? { ...existingTranslated } : undefined;
            })
            .filter((f: any) => f !== undefined) as any[];

          // Include any extra translated fields that are not in Default anymore (safety)
          const defaultIds = new Set(defaultFields.map((f: any) => f.id));
          const extras = languageFields.filter(
            (f: any) => !defaultIds.has(f.id),
          );
          if (extras.length) newFields = [...newFields, ...extras];
        } else {
          newFields = languageFields.map((el: any, i: number) =>
            i === indexInLang ? mergeTranslatedElement(el, updated) : el,
          );
        }

        return {
          ...prev,
          [activeLanguage]: {
            ...existingLanguageState,
            formFields: newFields,
            snapShot: defaultSnapshot,
          },
        } as AllLanguagesState;
      }

      return prev;
    });

    setIsDirtyTranslation(true);
    setSelectedElement(updated);
  };

  // Unified handler that delegates to appropriate function based on mode
  const handleElementUpdate = (updatedElement: any) => {
    if (activeLanguage === "Default") {
      handleDefaultElementUpdate(updatedElement);
    } else {
      handleElementTranslateUpdate(updatedElement);
    }
  };

  const handleDefaultDuplicateElement = (element: any, index: number) => {
    const currentElements = getValues("formFields");
    const newElement = {
      ...element,
      id: crypto.randomUUID(),
    };
    const updatedElements = [...currentElements];
    updatedElements.splice(index + 1, 0, newElement);
    setValue("formFields", updatedElements, { shouldDirty: true });
    setSelectedElement(newElement);
  };

  const handleDuplicateElement = (element: any, index: number) => {
    if (activeLanguage === "Default") {
      handleDefaultDuplicateElement(element, index);
    }
  };

  const handleDefaultDeleteElement = (elementId: string) => {
    const currentElements = getValues("formFields");
    const updatedElements = currentElements.filter(
      (element) => element.id !== elementId,
    );
    setValue("formFields", updatedElements, { shouldDirty: true });

    if (selectedElement?.id === elementId) {
      setSelectedElement(null);
      setCurrentStep(1);
    }
  };

  const handleDeleteElement = (elementId: string) => {
    if (activeLanguage === "Default") {
      handleDefaultDeleteElement(elementId);
    }
  };

  const handleDefaultBackToForm = () => {
    setSelectedElement(null);
    setIsFormTitleSelected(false);
    setCurrentStep(1);
    setSelectedTab(1);
  };

  const handleTranslationBackToForm = () => {
    setSelectedElement(null);
    setIsFormTitleSelected(false);
    setCurrentStep(1);
    setSelectedTab(1);
  };

  const handleBackToForm = () => {
    if (activeLanguage === "Default") {
      handleDefaultBackToForm();
    } else {
      handleTranslationBackToForm();
    }
  };

  // Sync Default translation state when form data changes (similar to registration form logic)
  // Mark languages as needing retranslation when Default changes - using compareObject

  useEffect(() => {
    if (actionData) {
      if (actionData.success) {
        // Store current selected languages before reset for toast display
        const languagesBeforeReset = [...selectedLanguages];

        if (actionData.message === "Created") {
          navigate(`/app/order/net-terms/${(actionData as any).data.id}`);
        }


        // Reset form and translation state together
        reset(
          createNetTermDefaultValues(
            (actionData as any).data,
            loaderData.merchant?.netTermSettingCount ?? 0,
          ),
        );

        // Reset translation dirty flag and capture current state as new original
        setIsDirtyTranslation(false);
        setOriginalTranslationsState(allLanguagesState);
        setOriginalSelectedLanguages(selectedLanguages);
        setSelectedElement(null);
        setIsFormTitleSelected(false);
        setCurrentStep(1);
        setSelectedTab(0);

        // Show toast for net term save success (use stored value before reset)
        if (actionData.translationError) {
          shopify.toast.show("Net term saved, but translation save failed", {
            isError: true,
          });
        } else if (languagesBeforeReset.length > 0) {
          shopify.toast.show("Net term and translations saved successfully");
        } else {
          shopify.toast.show("Net term saved successfully");
        }

        // Hide save bar after successful save
        shopify.saveBar.hide(SAVE_BAR_ID);
      } else {
        if (actionData.message === "Net term name already exists") {
          setError("name", {
            message: actionData.message,
          });
        }
        if (actionData.message === "Net term priority already exists") {
          setError("priority", {
            message: actionData.message,
          });
        }
        if (actionData.translationError) {
          shopify.toast.show("Failed to save translations", { isError: true });
        } else {
          shopify.toast.show("Something went wrong", { isError: true });
        }
      }
    }
  }, [
    actionData,
    navigate,
    reset,
    setError,
    loaderData.merchant?.netTermSettingCount,
  ]);

  return (
    <Page
      title="Setup Net term rule"
      backAction={{
        content: "Back",
        onAction: () => {
          navigate("/app/order/net-terms");
        },
      }}
      primaryAction={
        loaderData.action === "update" && {
          content:
            (loaderData as any).netTerm?.status === "INACTIVE"
              ? "Activate"
              : "Deactivate",
          onAction: () => {
            const formData = new FormData();
            formData.append("action", "update-status");
            formData.append("id", (loaderData as any).netTerm?.id.toString());
            formData.append(
              "status",
              (loaderData as any).netTerm?.status === "INACTIVE"
                ? "ACTIVE"
                : "INACTIVE",
            );
            submit(formData, { method: "post" });
          },
          primary: false,
          loading: navigation.state !== "idle",
        }
      }
      titleMetadata={
        loaderData.action === "update" &&
        ((loaderData as any).netTerm?.status === "INACTIVE" ? (
          <Badge tone="new">Inactive</Badge>
        ) : (
          <Badge tone="success">Active</Badge>
        ))
      }
    >
      <SaveBar
        id={SAVE_BAR_ID}
        open={isDirty || (loaderData as any).isDuplicate || isDirtyTranslation}
      >
        <button
          variant="primary"
          type="button"
          loading={navigation.state !== "idle" ? "true" : undefined}
          onClick={() => {
            // Use handleSubmit to ensure validation is performed
            handleSubmit(onValid, onInvalid)();
          }}
        ></button>
        <button
          type="button"
          onClick={() => {
            setCurrentStep(1);
            setSelectedTab(selectedTab);
            reset();

            // Reset translation state when discarding changes
            if (originalTranslationsState) {
              setAllLanguagesState(originalTranslationsState);
            }
            // Always restore selected languages to original state
            setSelectedLanguages([...originalSelectedLanguages]);
            setIsDirtyTranslation(false);
            setActiveLanguage("Default");
            shopify.saveBar.hide(SAVE_BAR_ID);
          }}
          loading={navigation.state !== "idle" ? "true" : undefined}
        ></button>
      </SaveBar>

      <Box paddingBlockEnd="1200">
        <DragDropContext onDragEnd={handleDragEnd}>
          <FormProvider {...netTermMethods}>
            <Layout>
              <Layout.Section>
                {/* Language Translation Tabs - Spanning full width */}
                <Box paddingBlockEnd="400">
                  <InlineStack gap="200">
                    <TabButton
                      label="Default"
                      onChangeTab={() => {
                        setActiveLanguage("Default");
                      }}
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
                        onChangeTab={async () => {
                          try {
                            const existLanguage = allLanguagesState[lang];

                            // Build defaultValue from current form values to ensure required fields are present
                            const currentFormValues = getValues();
                            const defaultValue = {
                              name: currentFormValues.name,
                              formName: currentFormValues.formName,
                              formFields: currentFormValues.formFields,
                              applyNetTermWithinOption:
                                currentFormValues.applyNetTermWithinOption,
                            } as NetTermTranslationValues & {
                              applyNetTermWithinOption: string;
                            };

                            // Check if retranslation is needed using the updated shouldRetranslate function
                            // This will use compareObject to check if default snapshot has changed

                            if (!existLanguage && lang !== "Default") {
                              // New language - translate
                              setActiveLanguage(lang);
                              const result = await getTranslateByLanguage(
                                lang,
                                defaultValue,
                              );
                              if (result) {
                                // Set language data with the new translated result
                                setAllLanguagesState((prev) => ({
                                  ...prev,
                                  [lang]: {
                                    ...result,
                                    snapShot: JSON.stringify({
                                      formName: defaultValue.formName,
                                      formFields: defaultValue.formFields,
                                      applyNetTermWithinOption:
                                        defaultValue.applyNetTermWithinOption,
                                    }),
                                  },
                                }));

                                // Mark as dirty since we added new translation
                                setIsDirtyTranslation(true);
                              }
                            } else {
                              setActiveLanguage(lang);
                            }
                          } catch (error) {
                            setActiveLanguage(lang);
                          }
                        }}
                        active={activeLanguage === lang}
                      />
                    ))}
                    <PopoverCustom
                      locales={loaderData.shopLocales}
                      openPopover={openPopover}
                      setOpenPopover={setOpenPopover}
                      selectedLanguages={selectedLanguages}
                      setActiveLanguage={setActiveLanguage}
                      onChangeSelectedLanguages={async (langs) => {
                        await handleSelectedLanguagesChange(langs);
                        setOpenPopover(false);
                      }}
                      storeName={loaderData?.storeName || ""}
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
                        fields or options) can only be made in the Default
                        language. You can edit the text content in the sidebar
                        and see the preview on the right.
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

                <InlineGrid
                  columns={{ xs: 1, sm: 1, md: "1fr 1fr", lg: "1fr 612px" }}
                  gap="400"
                >
                  <Box>
                    <div className="sticky top-0">
                      <Card roundedAbove="xs" padding="0">
                        <Box
                          paddingBlockStart="200"
                          paddingBlockEnd="400"
                          paddingInline="200"
                        >
                          {currentStep === 1 ? (
                            // Step 1: Show tabs (Settings and Form)
                            <Tabs
                              tabs={tabs}
                              selected={selectedTab}
                              onSelect={setSelectedTab}
                            >
                              {selectedTab === 0 && (
                                <NetTermSettingsTab
                                  isTranslationMode={
                                    activeLanguage !== "Default"
                                  }
                                  currentLanguageData={translatedFormData}
                                />
                              )}
                              {selectedTab === 1 && <NetTermFormTab />}
                            </Tabs>
                          ) : (
                            // Step 2: Show custom configuration
                            <NetTermCustomTab
                              selectedElement={selectedElement}
                              onBack={handleBackToForm}
                              onUpdate={handleElementUpdate}
                              formElements={translatedFormFields}
                              isFormTitleSelected={isFormTitleSelected}
                              isTranslationMode={activeLanguage !== "Default"}
                              currentLanguageData={translatedFormData}
                            />
                          )}
                        </Box>
                      </Card>
                    </div>
                  </Box>

                  <NetTermPreview
                    onElementClick={handleElementClick}
                    selectedElementId={selectedElement?.id}
                    onDuplicateElement={handleDuplicateElement}
                    onDeleteElement={handleDeleteElement}
                    onFormTitleClick={handleFormTitleClick}
                    isFormTitleSelected={isFormTitleSelected}
                    currentLanguageData={translatedFormData}
                    isTranslationMode={activeLanguage !== "Default"}
                    canDragAndDrop={activeLanguage === "Default"}
                    currentLanguageState={allLanguagesState}
                    activeLanguage={activeLanguage}
                  />
                </InlineGrid>
              </Layout.Section>
            </Layout>
          </FormProvider>
        </DragDropContext>
      </Box>
    </Page>
  );
}
