import React, { useEffect, useMemo, useState } from "react";
import FormField, { getFontWeightValue } from "./FormField";
import SuccessMessage from "./SuccessMessage";
import ErrorMessage from "./ErrorMessage";
import { getCountry } from "../constants";
import type {
  AssetUrls,
  FieldsErrorMap,
  FieldsValueMap,
  Question,
  QuestionConfig,
} from "../types";

// Window is globally augmented in src/global.d.ts

type InputType = "email" | "password" | "number" | "date" | "text";

// Translation helper functions
export const getTranslatedText = (
  text: string,
  textType: "formText" | "question",
  fieldPath: string,
  currentLanguage?: string,
  formId?: string,
): string => {
  if (!currentLanguage || currentLanguage === "Default") {
    return text;
  }

  const fullTranslationData = (window as any).sb2bGlData?.translationData;
  if (!fullTranslationData) {
    console.warn("No translation data available");
    return text;
  }

  // Find translation for current form
  const formTranslationKey = formId ? `${formId}_registration_form` : null;
  const formTranslations = formTranslationKey
    ? fullTranslationData[formTranslationKey]
    : null;

  if (!formTranslations || !formTranslations.translations[currentLanguage]) {
    console.warn(
      `No translations found for form ${formId} and language: ${currentLanguage}`,
    );
    return text;
  }

  try {
    const languageTranslations = formTranslations.translations[currentLanguage];
    let translatedText = text;

    if (textType === "formText" && languageTranslations.formTexts) {
      const formTexts = languageTranslations.formTexts;
      const fieldName = fieldPath.split(".").pop();

      switch (fieldName) {
        case "title":
          translatedText = formTexts.title || text;
          break;
        case "subTitle":
          translatedText = formTexts.subTitle || text;
          break;
        case "ctaButton":
          translatedText = formTexts.ctaButton || text;
          break;
        case "previosButton":
          translatedText = formTexts.previosButton || text;
          break;
        case "nextButton":
          translatedText = formTexts.nextButton || text;
          break;
        case "submitMessage":
          translatedText = formTexts.submitMessage || text;
          break;
        case "errorMessagePassword":
          translatedText = formTexts.errorMessagePassword || text;
          break;
        case "errorMessageRequired":
          translatedText = formTexts.errorMessageRequired || text;
          break;
        case "maxSizePerFileErrorMessage":
          translatedText = formTexts.maxSizePerFileErrorMessage || text;
          break;
        case "totalSizeErrorMessage":
          translatedText = formTexts.totalSizeErrorMessage || text;
          break;
        case "clickToUploadMessage":
          translatedText = formTexts.clickToUploadMessage || text;
          break;
        default:
          translatedText = text;
      }
    }

    if (textType === "question" && languageTranslations.questions) {
      const questions = languageTranslations.questions;
      const pathParts = fieldPath.split(".");

      for (const question of questions) {
        if (question.id && pathParts.includes(question.id.toString())) {
          const config = question.config;
          if (config) {
            const fieldName = pathParts[pathParts.length - 1];

            switch (fieldName) {
              case "label":
                translatedText = config.label || text;
                break;
              case "description":
                translatedText = config.description || text;
                break;
              case "errorMessage":
                translatedText = config.errorMessage || text;
                break;
              case "placeholder":
                translatedText = config.placeholder || text;
                break;
              default:
                translatedText = text;
            }
            break;
          }
        }
      }
    }

    return translatedText;
  } catch (error) {
    console.error("Error translating text:", error);
    return text;
  }
};

const RegistrationForm: React.FC = () => {
  const { currentForm: formSetting, allFormIds } =
    window?.snapB2bRegistrationFormData || {};

  const assetUrls: AssetUrls = window?.sb2bAssetUrls || {};

  // Debug logging
  console.debug("[SB2B] Form setting received:", formSetting);
  console.debug("[SB2B] All form IDs:", allFormIds);
  console.debug("[SB2B] Form questions:", formSetting?.questions);

  // Get current language and translation data with fallback logic
  const getCurrentLanguage = (): string => {
    const fullTranslationData =
      (window as any).sb2bGlData?.translationData || {};
    if (!fullTranslationData) {
      console.debug(
        "[SB2B][i18n] No translation data available, using Default",
      );
      return "Default";
    }

    // Find translation for current form
    const formTranslationKey = formSetting?.id
      ? `${formSetting.id}_registration_form`
      : null;
    const formTranslations = formTranslationKey
      ? fullTranslationData[formTranslationKey]
      : null;

    if (!formTranslations) {
      console.debug(
        "[SB2B][i18n] No translations found for current form, using Default",
      );
      return "Default";
    }

    const availableLangs = formTranslations?.language || [];
    console.debug(
      "[SB2B][i18n] Available language translations for form:",
      availableLangs,
    );

    // First try to get from Shopify locale directly
    const shopifyLocale = (window as any).Shopify?.locale || "";
    console.debug("[SB2B][i18n] Shopify.locale:", shopifyLocale);

    if (shopifyLocale && availableLangs.includes(shopifyLocale)) {
      // Exact match first (e.g., zh-CN)
      if (formTranslations.translations[shopifyLocale]) {
        console.debug(
          "[SB2B][i18n] Using exact Shopify locale match:",
          shopifyLocale,
        );
        return shopifyLocale;
      }
    }

    if (shopifyLocale) {
      // Try base language (e.g., zh)
      const languagePart = shopifyLocale.split("-")[0];
      console.debug("[SB2B][i18n] Shopify language part:", languagePart);
      if (
        availableLangs.includes(languagePart) &&
        formTranslations.translations[languagePart]
      ) {
        console.debug("[SB2B][i18n] Using base language match:", languagePart);
        return languagePart;
      }
    }

    // Fallback to liquid-provided currentLanguage
    const liquidCurrentLanguage = (window as any).sb2bGlData?.currentLanguage;
    console.debug(
      "[SB2B][i18n] Liquid currentLanguage:",
      liquidCurrentLanguage,
    );
    if (
      liquidCurrentLanguage &&
      availableLangs.includes(liquidCurrentLanguage) &&
      formTranslations.translations[liquidCurrentLanguage]
    ) {
      console.debug(
        "[SB2B][i18n] Using liquid currentLanguage match:",
        liquidCurrentLanguage,
      );
      return liquidCurrentLanguage;
    }

    console.debug("[SB2B][i18n] Fallback to Default language");
    // Final fallback to Default
    return "Default";
  };

  const currentLanguage = getCurrentLanguage();
  console.debug(
    "[SB2B][i18n] Final currentLanguage selected:",
    currentLanguage,
  );
  const isPrimaryLanguage =
    (window as any).sb2bGlData?.isPrimaryLanguage ||
    currentLanguage === "Default";

  const isMultipleStep = formSetting?.template === "multi-step";

  const [fieldsValue, setFieldsValue] = useState<FieldsValueMap>({});
  const [fieldsError, setFieldsError] = useState<FieldsErrorMap>({});
  const [formResponseMessage, setFormResponseMessage] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isSubmitSuccess, setIsSubmitSuccess] = useState<boolean>(false);
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [uploadStatus, setUploadStatus] = useState<string>("");

  const getQuestionsByStep = useMemo(() => {
    return () => {
      if (!formSetting?.questions) return {} as Record<number, Question[]>;
      const questionsByStep: Record<number, Question[]> = {};
      formSetting.questions.forEach((question) => {
        if (question && question.step) {
          if (!questionsByStep[question.step]) {
            questionsByStep[question.step] = [];
          }
          questionsByStep[question.step].push(question);
        }
      });

      const questionsWithoutStep = formSetting.questions.filter(
        (question): question is Question => Boolean(question && !question.step),
      );
      if (questionsWithoutStep.length > 0 && questionsByStep[1]) {
        questionsByStep[1] = [...questionsByStep[1], ...questionsWithoutStep];
      }
      return questionsByStep;
    };
  }, [formSetting?.questions]);

  const getCurrentQuestions = (): Question[] => {
    if (!formSetting?.questions) return [];
    if (isMultipleStep) {
      const questionsByStep = getQuestionsByStep();
      const currentStepNumber = currentStep + 1;
      return questionsByStep[currentStepNumber] || [];
    } else {
      return Array.isArray(formSetting.questions)
        ? (formSetting.questions.filter(Boolean) as Question[])
        : [];
    }
  };

  const currentQuestions = getCurrentQuestions();

  const handleNextStep = () => {
    if (isMultipleStep) {
      // Validate current step before moving to next step
      const currentStepErrors = validateForm(fieldsValue);
      const currentStepNumber = currentStep + 1;

      // Get questions for current step
      const questionsByStep = getQuestionsByStep();
      const currentStepQuestions = questionsByStep[currentStepNumber] || [];

      // Check if there are any errors for current step questions
      const hasCurrentStepErrors = currentStepQuestions.some(
        (question) => currentStepErrors[question.id],
      );

      if (hasCurrentStepErrors) {
        // Update errors for current step
        setFieldsError(currentStepErrors);
        return; // Don't proceed to next step
      }

      // If no errors, proceed to next step
      const totalSteps = Object.keys(questionsByStep).length;
      if (currentStep < totalSteps - 1) {
        setCurrentStep(currentStep + 1);
        // Clear errors when moving to next step
        setFieldsError({});
      }
    }
  };

  const handlePreviousStep = () => {
    if (isMultipleStep && currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  // Loading Spinner Component
  const LoadingSpinner = () => (
    <svg
      className="sb2b-spinner"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      style={{
        width: "16px",
        height: "16px",
        marginRight: "8px",
        animation: "spin 1s linear infinite",
      }}
    >
      <style>
        {`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}
      </style>
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
        style={{ opacity: 0.25 }}
      ></circle>
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
        style={{ opacity: 0.75 }}
      ></path>
    </svg>
  );

  const renderNavigation = () => {
    if (!formSetting) return null;
    if (isMultipleStep) {
      const questionsByStep = getQuestionsByStep();
      const totalSteps = Object.keys(questionsByStep).length;
      return (
        <div className="sb2b__form--navigation-container w-100">
          <div className="sb2b__form--navigation d-flex jc-end">
            {currentStep > 0 && (
              <button
                className="sb2b__btn--navigation sb2b__btn-previous sb2b__btn-shadow"
                style={{
                  background:
                    formSetting.appearanceSettings?.secondaryButtonColor,
                }}
                type="button"
                onClick={handlePreviousStep}
                disabled={isSubmitting}
              >
                {getTranslatedText(
                  formSetting.previosButton || "Previous",
                  "formText",
                  "previosButton",
                  currentLanguage,
                  formSetting?.id,
                )}
              </button>
            )}
            {currentStep < totalSteps - 1 && (
              <button
                className="sb2b__btn--navigation sb2b__btn-next sb2b__btn-shadow"
                style={{
                  background:
                    formSetting.appearanceSettings?.primaryButtonColor,
                }}
                type="button"
                onClick={handleNextStep}
              >
                {getTranslatedText(
                  formSetting.nextButton || "Next",
                  "formText",
                  "nextButton",
                  currentLanguage,
                  formSetting?.id,
                )}
              </button>
            )}
            {currentStep === totalSteps - 1 && (
              <button
                className="sb2b__btn--navigation sb2b__btn-submit sb2b__btn-shadow d-flex alt-center jc-center"
                style={{
                  width: isSubmitting ? "auto" : "fit-content",
                  minWidth: "120px",
                  background:
                    formSetting.appearanceSettings?.primaryButtonColor,
                  opacity: isSubmitting ? 0.8 : 1,
                  cursor: isSubmitting ? "not-allowed" : "pointer",
                }}
                type="submit"
                disabled={isSubmitting}
                onClick={handleSubmitForm}
              >
                {isSubmitting ? (
                  <>
                    <LoadingSpinner />
                    {uploadStatus || "Submitting..."}
                  </>
                ) : (
                  getTranslatedText(
                    formSetting.ctaButton || "Submit",
                    "formText",
                    "ctaButton",
                    currentLanguage,
                    formSetting?.id,
                  )
                )}
              </button>
            )}
          </div>
          {isSubmitting && (
            <div
              className="sb2b__loading-message"
              style={{
                textAlign: "center",
                marginTop: "10px",
                fontSize: "13px",
                color: "#666",
                fontStyle: "italic",
              }}
            >
              We’re processing your submission. Please don’t close this window.
            </div>
          )}
        </div>
      );
    }
    return (
      <div className="sb2b__form--navigation-container w-100">
        <button
          className="sb2b__btn--navigation sb2b__btn-submit sb2b__btn-shadow d-flex alt-center jc-center"
          style={{
            background: formSetting.appearanceSettings?.primaryButtonColor,
            opacity: isSubmitting ? 0.8 : 1,
            cursor: isSubmitting ? "not-allowed" : "pointer",
          }}
          type="submit"
          disabled={isSubmitting}
          onClick={handleSubmitForm}
        >
          {isSubmitting ? (
            <>
              <LoadingSpinner />
              {uploadStatus || "Submitting..."}
            </>
          ) : (
            getTranslatedText(
              formSetting?.ctaButton || "Submit",
              "formText",
              "ctaButton",
              currentLanguage,
              formSetting?.id,
            )
          )}
        </button>
        {isSubmitting && (
          <div
            className="sb2b__loading-message"
            style={{
              textAlign: "center",
              marginTop: "10px",
              fontSize: "13px",
              color: "#666",
              fontStyle: "italic",
            }}
          >
            We’re processing your submission. Please don’t close this window.
          </div>
        )}
      </div>
    );
  };

  useEffect(() => {
    if (formSetting?.questions) {
      const initialValues: FieldsValueMap = {};
      const allQuestions = isMultipleStep
        ? (formSetting.questions.filter(Boolean) as Question[])
        : (formSetting.questions as Question[]);

      const countryField = allQuestions.find(
        (q) => q?.type === "dropdown" && q?.config?.dropType === "country",
      );
      const countryFieldId = countryField?.id;

      allQuestions.forEach((question) => {
        if (!question || !question.config) return;
        switch (question.type) {
          case "textResponse":
          case "paragraph":
            initialValues[question.id] = "";
            break;
          case "multipleChoice": {
            const highlightedOption = question.config?.options?.find(
              (opt) => opt.highlight,
            );
            initialValues[question.id] = highlightedOption?.value || "";
            break;
          }
          case "checkbox":
            initialValues[question.id] =
              question.config?.options
                ?.filter((opt) => opt.highlight)
                ?.map((opt) => opt.value) || [];
            break;
          case "dropdown":
            if (
              question.config?.dropType === "country" ||
              question.config?.dropType === "state"
            ) {
              initialValues[question.id] = "";
            } else {
              const defaultOption = question.config?.options?.find(
                (opt) => opt.highlight,
              );
              initialValues[question.id] = defaultOption?.value || "";
            }
            break;
          case "termAndCondition":
            initialValues[question.id] =
              question.config?.checkedByDefault || false;
            break;
          default:
            initialValues[question.id] = "";
        }
      });

      //   if (countryFieldId) {
      //     initialValues.country = "";
      //   }

      setFieldsValue(initialValues);
    }
  }, [formSetting, isMultipleStep]);

  useEffect(() => {
    if (allFormIds && formSetting && !allFormIds.includes(formSetting.id)) {
      console.warn(
        "[SB2B] Form ID not found in allFormIds:",
        formSetting.id,
        allFormIds,
      );
      // Don't set status to false, just log warning
    }
  }, [allFormIds, formSetting]);

  const uploadFiles = async (
    files: File[],
    formData: Record<string, any>,
  ): Promise<{ fileIds: string; urls: string }[]> => {
    if (files.length === 0) return [];

    const CHUNK_SIZE = 500 * 1024; // 500KB
    const MAX_CONCURRENT = 5; // Maximum concurrent chunk uploads
    const uploadedFileIds: { fileIds: string; urls: string }[] = [];
    
    let fileCount = 0;
    const totalFiles = files.length;

    for (const file of files) {
      fileCount++;
      setUploadStatus(`Submitting and Uploading file ${fileCount}/${totalFiles}...`);
      
      const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
      const fileId = `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      // Queue-based chunk upload
      await new Promise<void>((resolve, reject) => {
        let currentConcurrent = 0;
        let nextChunkIndex = 0;
        let completedChunks = 0;

        const uploadChunk = async (chunkIndex: number) => {
          const start = chunkIndex * CHUNK_SIZE;
          const end = Math.min(file.size, start + CHUNK_SIZE);
          const chunk = file.slice(start, end);

          const formData = new FormData();
          formData.append("chunk", chunk);
          formData.append("fileName", file.name);
          formData.append("fileId", fileId);
          formData.append("chunkIndex", chunkIndex.toString());
          formData.append("totalChunks", totalChunks.toString());

          // Retry logic for robustness
          let retries = 3;
          while (retries > 0) {
            try {
              const response = await fetch(
                "/apps/snap-b2b/netterms/upload-chunk",
                {
                  method: "POST",
                  body: formData,
                },
              );

              if (!response.ok) {
                throw new Error(
                  `Chunk ${chunkIndex} upload failed with status ${response.status}`,
                );
              }
              break; // Success
            } catch (err) {
              retries--;
              if (retries === 0) throw err;
              await new Promise((r) => setTimeout(r, 1000)); // Wait before retry
            }
          }

          return;
        };

        const startNextChunk = () => {
          if (nextChunkIndex >= totalChunks) return;

          const chunkIndex = nextChunkIndex++;
          currentConcurrent++;

          uploadChunk(chunkIndex)
            .then(() => {
              completedChunks++;
              if (completedChunks === totalChunks) {
                resolve();
              }
            })
            .catch((err) => {
              reject(err);
            })
            .finally(() => {
              currentConcurrent--;
              startNextChunk(); // Start next chunk when current one finishes
            });
        };

        // Start initial batch of uploads
        const initialBatchSize = Math.min(MAX_CONCURRENT, totalChunks);
        if (initialBatchSize === 0) {
          resolve();
          return;
        }

        for (let i = 0; i < initialBatchSize; i++) {
          startNextChunk();
        }
      });

      // Notify server to assemble chunks
      const assembleRes = await fetch(
        "/apps/snap-b2b/netterms/assemble-chunks",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fileName: file.name, fileId, totalChunks }),
        },
      );

      const assembleData = await assembleRes.json();
      if (!assembleRes.ok) {
        throw new Error(assembleData.error || "File assembly/upload failed");
      }
      uploadedFileIds.push({
        fileIds: assembleData?.alt,
        urls: assembleData?.url,
      });
    }

    // Object.keys(formData).forEach((key) => {
    //   if (Array.isArray(formData[key]) && formData[key].length > 0) {
    //     setFormData((prev) => ({
    //       ...prev,
    //       [key]: uploadedFileIds,
    //     }));
    //   }
    // });
    return uploadedFileIds as { fileIds: string; urls: string }[];
  };

  const handleFileUploads = async (formData: Record<string, any>) => {
    // Collect all files from form data

    const allFilesWithId: { id: string; files: File[] }[] = [];

    const allFiles: File[] = [];

    Object.keys(formData).forEach((key) => {
      const value = formData[key];
      if (
        Array.isArray(value) &&
        value.length > 0 &&
        value[0] instanceof File
      ) {
        allFilesWithId.push({ id: key, files: value });
      }
    });

    let fieldNames: { id: string; fileIds: string[]; urls: string[] }[] = [];
    
    // Check if there are any files to upload
    const totalFieldsWithFiles = allFilesWithId.filter(item => item.files.length > 0).length;
    
    if (totalFieldsWithFiles > 0) {
        setUploadStatus("Preparing uploads...");
    }

    for (const { id, files } of allFilesWithId) {
      if (files.length > 0) {
        //   setIsUploadingFiles(true);
        //   setFileUploadError(""); // Clear previous errors
        try {
          const uploadedFileIds = await uploadFiles(files, formData);
          fieldNames.push({
            id,
            fileIds: uploadedFileIds.map((file) => file.fileIds),
            urls: uploadedFileIds.map((file) => file.urls),
          });
          // setUploadedFileIds(fileIds);
          // fieldNames = fileIds;
        } catch (error) {
          console.error("File upload failed:", error);
          const errorMessage =
            error instanceof Error ? error.message : "File upload failed";
          // setFileUploadError(errorMessage);
          throw error;
        } finally {
          // setIsUploadingFiles(false);
        }
      }
    }
    return fieldNames;
  };

  const getInputType = (
    validateType?: QuestionConfig["validate"],
    saveAs?: QuestionConfig["saveAs"],
  ): InputType => {
    const type = (validateType || saveAs) as string | undefined;
    switch (type) {
      case "email":
        return "email";
      case "password":
        return "password";
      case "number":
        return "number";
      case "dateTime":
        return "date";
      default:
        return "text";
    }
  };

  const evaluateCondition = (
    fieldValue: unknown,
    operator: "contain" | "is" | "isNot" | "notContain",
    value: string,
  ): boolean => {
    const v = fieldValue as string | string[] | undefined;
    switch (operator) {
      case "contain":
        return typeof v === "string" && v.includes(value);
      case "is":
        return Array.isArray(v) ? v.some((x) => x === value) : v === value;
      case "isNot":
        // eslint-disable-next-line eqeqeq
        return (v as any) != value;
      case "notContain":
        return typeof v === "string" ? !v.includes(value) : true;
      default:
        return false;
    }
  };

  const isQuestionVisible = (questionId?: number): boolean => {
    if (!questionId || !formSetting?.rules) return true;
    let isVisible = true;
    formSetting.rules
      .filter((rule) => rule.targetQuestionId === questionId)
      .forEach((rule) => {
        let conditionResult = true;
        if (rule.logic === "all") {
          conditionResult = rule.conditions.every((condition) => {
            const fieldValue = fieldsValue[condition.questionId] || "";
            return evaluateCondition(
              fieldValue,
              condition.operator,
              condition.value,
            );
          });
        } else if (rule.logic === "any") {
          conditionResult = rule.conditions.some((condition) => {
            const fieldValue = fieldsValue[condition.questionId] || "";
            return evaluateCondition(
              fieldValue,
              condition.operator,
              condition.value,
            );
          });
        }
        if (rule.action === "show") {
          isVisible = conditionResult;
        } else if (rule.action === "hide") {
          isVisible = !conditionResult;
        }
      });
    return isVisible;
  };

  const validateForm = (values: FieldsValueMap): FieldsErrorMap => {
    const errors: FieldsErrorMap = {};
    if (!formSetting?.questions) return errors;

    let questionsToValidate: Question[];
    if (isMultipleStep) {
      const questionsByStep = getQuestionsByStep();
      const currentStepNumber = currentStep + 1;
      questionsToValidate = questionsByStep[currentStepNumber] || [];
    } else {
      questionsToValidate = formSetting.questions.filter(Boolean) as Question[];
    }

    questionsToValidate.forEach((question) => {
      if (!question || !question.config) return;
      const { id, config } = question;
      const { errorMessage, required, saveAs } = config as QuestionConfig & {
        errorMessage?: string;
      };
      if (isQuestionVisible(id)) {
        if (saveAs === "password") {
          const text = values[id] as string | undefined;
          if (text && text.length > 0 && text.length < 8) {
            errors[id] = getTranslatedText(
              "Password must be at least 8 characters long",
              "formText",
              "errorMessagePassword",
              currentLanguage,
              formSetting?.id,
            );
          }
        }
        const v = values[id] as string | string[] | undefined;
        if (
          required &&
          (!v || (Array.isArray(v) ? v.length === 0 : v.length === 0))
        ) {
          const translatedErrorMessage = errorMessage
            ? getTranslatedText(
                errorMessage,
                "question",
                "errorMessage",
                currentLanguage,
                formSetting?.id,
              )
            : getTranslatedText(
                "This field is required",
                "formText",
                "errorMessageRequired",
                currentLanguage,
                formSetting?.id,
              );
          errors[id] = translatedErrorMessage;
        }
      }
    });
    return errors;
  };

  const handleSubmitForm: React.FormEventHandler<
    HTMLFormElement | HTMLButtonElement
  > = async (e) => {
    e.preventDefault();
    const errors = validateForm(fieldsValue);
    setFieldsError(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }
    setIsSubmitting(true);
    const fileFields = await handleFileUploads(fieldsValue);
    try {
      const formData = {
        form: {
          id: formSetting?.id,
          updatedAt: formSetting?.updatedAt,
        },
        questions: Object.keys(fieldsValue).map((id) => {
          if (fileFields.find((field) => field.id === id)) {
            return {
              id: Number(id),
              value: fileFields.find((field) => field.id === id)?.fileIds,
              urls: fileFields.find((field) => field.id === id)?.urls,
            };
          }
          return {
            id: Number(id),
            value: (fieldsValue as any)[id],
            urls: fileFields.find((field) => field.id === id)?.urls,
          };
        }),
      };
      const response = await fetch("/apps/snap-b2b/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const result = await response.json();
      if (result.success) {
        if (window.Shopify?.shop === "skylos-foods.myshopify.com") {
          window.location.href = "/";
        } else {
          setFormResponseMessage(
            getTranslatedText(
              formSetting?.submitMessage || "Your form has been recorded!",
              "formText",
              "submitMessage",
              currentLanguage,
              formSetting?.id,
            ),
          );
          setIsSubmitSuccess(true);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      } else {
        if (result.ec === 700 && formSetting?.questions) {
          const allQuestions = isMultipleStep
            ? (formSetting.questions.filter((q): q is Question =>
                Boolean(q),
              ) as Question[])
            : (formSetting.questions as Question[]);
          const emailFieldId = allQuestions.find(
            (q) => q.config?.saveAs === "email",
          )?.id;
          if (emailFieldId) {
            setFieldsError((prev) => ({
              ...prev,
              [emailFieldId]: getTranslatedText(
                "There is an existing submission with this email",
                "question",
                `${emailFieldId}.errorMessage`,
                currentLanguage,
                formSetting?.id,
              ),
            }));
          }
        }
        setFormResponseMessage(
          getTranslatedText(
            "There was an error submitting the form",
            "formText",
            "submitMessage",
            currentLanguage,
            formSetting?.id,
          ),
        );
      }
    } catch (error) {
      setFormResponseMessage(
        getTranslatedText(
          "There was an error submitting the form",
          "formText",
          "submitMessage",
          currentLanguage,
          formSetting?.id,
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFieldChange = (fieldId: number, value: any) => {
    setFieldsValue((prev) => {
      const newData: FieldsValueMap = { ...prev, [fieldId]: value };
      if (fieldId && formSetting?.questions) {
        const question = (formSetting.questions as Question[]).find(
          (q) => q?.id === fieldId,
        );
        if (
          question?.type === "dropdown" &&
          question?.config?.dropType === "country"
        ) {
          //   newData.country = value as any;
          const country = getCountry(String(value));
          if (formSetting?.questions) {
            const stateField = (formSetting.questions as Question[]).find(
              (q) => q?.type === "dropdown" && q?.config?.dropType === "state",
            );
            if (stateField) {
              newData[stateField.id] = country?.zones?.[0]?.code || "";
            }
          }
        }
      }
      return newData;
    });
    if ((fieldsError as any)[fieldId]) {
      setFieldsError((prev) => ({ ...prev, [fieldId]: "" }));
    }
  };

  // Check if form exists and has questions
  if (
    !formSetting ||
    !formSetting?.questions ||
    formSetting.questions.length === 0
  ) {
    console.error("[SB2B] Form not found or has no questions:", formSetting);
    return null;
  }
  if (isSubmitSuccess) {
    return (
      <SuccessMessage
        message={formResponseMessage}
        assetUrls={assetUrls}
        enableCopyright={Boolean((window as any)?.sb2bGlData?.enableCopyright)}
      />
    );
  }
  const countryField = currentQuestions.find(
    (q) => q?.type === "dropdown" && q?.config?.dropType === "country",
  );
  const countryFieldId = countryField?.id ?? 0;

  return (
    <div className="sb2b__form--body d-flex f-direction-col jc-center alt-center">
      <div
        className="sb2b__form--container d-flex f-direction-col"
        style={{
          maxWidth: `${formSetting.appearanceSettings?.formWidth}px`,
          background:
            formSetting.appearanceSettings?.backgroundType === "solid"
              ? formSetting.appearanceSettings?.backgroundColor1
              : `linear-gradient(135deg, ${formSetting.appearanceSettings?.backgroundColor1}, ${formSetting.appearanceSettings?.backgroundColor2})`,
        }}
      >
        <div className="sb2b__form--header d-flex f-direction-col">
          <span
            className="sb2b__form-name t-align-center"
            style={{
              fontSize: `${formSetting.appearanceSettings?.fontSize || 14}px`,
              fontWeight: getFontWeightValue(
                formSetting.appearanceSettings?.fontWeight || "medium",
              ) as any,
              color: formSetting.appearanceSettings?.headingColor || "#303030",
            }}
          >
            {getTranslatedText(
              formSetting.title || "",
              "formText",
              "title",
              currentLanguage,
              formSetting?.id,
            )}
          </span>

          {formSetting.subTitle && (
            <span
              className="sb2b__form-subtitle t-align-center"
              style={{
                fontSize: `${formSetting.appearanceSettings?.fontSize || 14}px`,
                color: "#616161",
                lineHeight: "normal",
              }}
            >
              {getTranslatedText(
                formSetting.subTitle,
                "formText",
                "subTitle",
                currentLanguage,
                formSetting?.id,
              )}
            </span>
          )}
        </div>

        <form
          className="sb2b__registration-form w-100"
          onSubmit={handleSubmitForm}
        >
          <div className="sb2b__registration-form-fields w-100">
            {currentQuestions?.map((question, index) => {
              const countryValue = fieldsValue[countryFieldId] || "";
              return (
                <FormField
                  key={question?.id || index}
                  question={question}
                  value={(fieldsValue as any)[question?.id]}
                  error={(fieldsError as any)[question?.id]}
                  isVisible={isQuestionVisible(question?.id)}
                  getInputType={getInputType}
                  onChange={handleFieldChange}
                  assetUrls={assetUrls}
                  countryValue={countryValue}
                  appearanceSettings={formSetting.appearanceSettings}
                  currentLanguage={currentLanguage}
                  formId={formSetting?.id}
                />
              );
            })}
          </div>

          {renderNavigation()}

          {Boolean((window as any)?.sb2bGlData?.enableCopyright) && (
            <a
              className="sb2b__copyright d-block t-align-center"
              href="https://wizzcommerce.io/"
              target="_blank"
              rel="noopener noreferrer"
            >
              © WizzCommerce
            </a>
          )}
        </form>

        {formResponseMessage && !isSubmitSuccess && (
          <ErrorMessage message={formResponseMessage} assetUrls={assetUrls} />
        )}
      </div>
    </div>
  );
};

export default RegistrationForm;
