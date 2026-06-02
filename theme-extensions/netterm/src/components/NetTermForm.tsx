import React, { useState } from "react";
import { createPortal } from "react-dom";
import { validateForm } from "../utils/validate";
import NetTermFormHeader from "./NetTermFormHeader";
import { getTranslatedText } from "../utils/translation";
import NetTermOrderSummary from "./NetTermOrderSummary";
import NetTermSubmitButton from "./NetTermSubmitButton";
import NetTermShippingAddress from "./NetTermShippingAddress";
import NetTermContactInformation from "./NetTermContactInformation";
import { getCountries } from "../constants";
import type { CartData } from "../types/cart";
import type { CalculatedOrder } from "../types/caculatedOrder";
import type { FormFieldConfig } from "../utils/generate-form-fields";
import CloseIcon from "./icon/CloseIcon";
import type { SaveAsType } from "../types/form";
import NetTermSuccess from "./NetTermSuccess";

interface NetTermFormProps {
  isOpen: boolean;
  onClose: () => void;
  formFields: FormFieldConfig[];
  formName: string;
  dueDate: string;
  cart: CartData;
  shippingRates: Record<string, any>[];
  setShippingRates: (shippingRates: Record<string, any>[]) => void;
  moneyFormat: string;
}
const NetTermForm: React.FC<NetTermFormProps> = ({
  isOpen,
  onClose,
  formFields,
  formName,
  dueDate,
  cart,
  shippingRates,
  setShippingRates,
  moneyFormat,
}) => {
  const prepareFormData = (formFields: FormFieldConfig[]) => {
    return formFields.reduce(
      (acc, field) => {
        // Use field.id as the key for form data - it's always unique
        const fieldKey = field.id;
        acc[fieldKey] = "";

        if (field.type == "termsAndConditions") {
          acc[fieldKey] = field.isCheckedByDefault ? true : false;
        }

        if (field.type == "dropdown") {
          acc[fieldKey] = field.options[0].value;
        }

        if (field.type == "checkbox") {
          acc[fieldKey] = field.options
            .filter((option) => option.isDefaultSelected)
            .map((option) => option.value);
        }

        if (field.type == "multipleChoice") {
          acc[fieldKey] =
            field.options.find((option) => option.isDefaultSelected)?.value ||
            "";
        }
        const currentCountry = window.sb2bGlData.localization.country.iso_code;
        if (field?.saveAs === ("COUNTRY" as SaveAsType)) {
          acc[fieldKey] = currentCountry;
        }
        const countries = getCountries();
        const country = countries.find(
          (country) => country.code === currentCountry,
        );
        if (country && field?.saveAs === ("STATE" as SaveAsType)) {
          acc[fieldKey] = country?.zones?.[0]?.code || "";
        }

        return acc;
      },
      {} as Record<string, any>,
    );
  };
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<Record<string, any>>({});

  React.useEffect(() => {
    setFormData(prepareFormData(formFields));
  }, [formFields]);
  // const [shippingRates, setShippingRates] = useState<Record<string, any>[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isContinueLoading, setIsContinueLoading] = useState(false);
  const [isShippingMethodLoading, setIsShippingMethodLoading] = useState(false);
  const [shippingError, setShippingError] = useState<string>("");
  const [fileUploadError, setFileUploadError] = useState<string>("");
  const [calculatedDraftOrder, setCalculatedDraftOrder] =
    useState<CalculatedOrder | null>(null);
  const [orderNumber, setOrderNumber] = useState<string>("");
  const [uploadedFileIds, setUploadedFileIds] = useState<string[]>([]);
  const [isUploadingFiles, setIsUploadingFiles] = useState(false);

  // Prevent body scroll when modal is open
  React.useEffect(() => {
    if (isOpen) {
      document.body.classList.add("sb2b__netterm-modal-open");
    } else {
      document.body.classList.remove("sb2b__netterm-modal-open");
    }

    return () => {
      document.body.classList.remove("sb2b__netterm-modal-open");
    };
  }, [isOpen]);

  // Handle ESC key to close modal
  React.useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, onClose]);

  const handleInputChange = (
    field: string,
    value: string | boolean | string[],
  ) => {
    setFormData((prev) => {
      const newData = { ...prev, [field]: value };

      // Reset zone when country changes
      if (field === "country") {
        const country = getCountries().find(
          (country) => country.code === value,
        );
        newData.state = country?.zones?.[0]?.code || "";
      }

      return newData;
    });

    // Clear error when user starts typing
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const uploadFiles = async (files: File[]): Promise<string[]> => {
    if (files.length === 0) return [];

    const CHUNK_SIZE = 500 * 1024; // 500KB
    const MAX_CONCURRENT = 5; // Maximum concurrent chunk uploads
    const uploadedFileIds: string[] = [];

    for (const file of files) {
      const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
      const fileId = `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      // Queue-based chunk upload
      let currentConcurrent = 0;
      let nextChunkIndex = 0;
      const uploadPromises: Promise<any>[] = [];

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

        const response = await fetch("/apps/snap-b2b/netterms/upload-chunk", {
          method: "POST",
          body: formData,
        });

        if (!response.ok) {
          throw new Error(`Chunk ${chunkIndex} upload failed`);
        }

        return response;
      };

      const startNextChunk = () => {
        if (nextChunkIndex >= totalChunks) return;

        const chunkIndex = nextChunkIndex++;
        currentConcurrent++;

        const promise = uploadChunk(chunkIndex).finally(() => {
          currentConcurrent--;
          startNextChunk(); // Start next chunk when current one finishes
        });

        uploadPromises.push(promise);

        if (currentConcurrent < MAX_CONCURRENT) {
          startNextChunk(); // Start more chunks if under limit
        }
      };

      // Start initial batch of uploads
      for (let i = 0; i < Math.min(MAX_CONCURRENT, totalChunks); i++) {
        startNextChunk();
      }

      // Wait for all chunks to complete
      await Promise.all(uploadPromises);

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

      uploadedFileIds.push(assembleData?.alt);
    }

    Object.keys(formData).forEach((key) => {
      if (Array.isArray(formData[key]) && formData[key].length > 0) {
        setFormData((prev) => ({
          ...prev,
          [key]: uploadedFileIds,
        }));
      }
    });
    return uploadedFileIds;
  };

  const handleFileChange = (fieldName: string, files: File[]) => {
    setFormData((prev) => ({
      ...prev,
      [fieldName]: files,
    }));

    // Clear error when user uploads files
    if (errors[fieldName]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[fieldName];
        return newErrors;
      });
    }
  };

  const handleValidateForm = (): boolean => {
    const newErrors = validateForm(formData, formFields);
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const fetchShippingRates = async (formData: Record<string, any>) => {
    try {
      const countryField = formFields.find(
        (field) =>
          field?.type === "textResponse" &&
          field?.saveAs === ("COUNTRY" as SaveAsType),
      );
      const stateField = formFields.find(
        (field) =>
          field?.type === "textResponse" &&
          field?.saveAs === ("STATE" as SaveAsType),
      );
      const postalCodeField = formFields.find(
        (field) =>
          field?.type === "textResponse" &&
          field?.saveAs === ("POSTAL_CODE" as SaveAsType),
      );
      const baseUrl = `/cart/shipping_rates.json`;
      const params = new URLSearchParams({
        "shipping_address[zip]": formData[postalCodeField?.id] || "",
        "shipping_address[country]": formData[countryField?.id] || "",
        ...(formData[stateField?.id]
          ? { "shipping_address[province]": formData[stateField?.id] || "" }
          : {}),
      });

      const res = await fetch(`${baseUrl}?${params}`);
      const data = await res.json();

      if (!res.ok) {
        setShippingError(Object.values(data).join(", "));
        return { hasShippingRates: false, shippingRatesResult: [] };
      }
      if (data.shipping_rates.length === 0) {
        setShippingError("No shipping rates found");
        return { hasShippingRates: false, shippingRatesResult: [] };
      }

      setShippingRates(data.shipping_rates || []);
      setShippingError("");
      // Only set default shipping method if none is selected
      if (!formData.shippingMethod) {
        handleInputChange("shippingMethod", data.shipping_rates[0].code);
      }
      return {
        hasShippingRates: true,
        shippingRatesResult: data.shipping_rates || [],
      };
    } catch (error) {
      console.error("Error fetching shipping rates:", error);

      return {
        hasShippingRates: false,
        shippingRatesResult: [],
      };
    }
  };

  const prepareRequestPayload = (
    shippingRates: Record<string, any>[],
    method: string,
    formFields: FormFieldConfig[],
    fileNames?: { id: string; fileIds: string[] }[],
  ) => {
    const firstNameField = formFields.find(
      (field) => field.type === "textResponse" && field.saveAs === "FIRST_NAME",
    );
    const lastNameField = formFields.find(
      (field) => field.type === "textResponse" && field.saveAs === "LAST_NAME",
    );
    const addressField = formFields.find(
      (field) => field.type === "textResponse" && field.saveAs === "ADDRESS",
    );
    const cityField = formFields.find(
      (field) => field.type === "textResponse" && field.saveAs === "CITY",
    );
    const postalCodeField = formFields.find(
      (field) =>
        field.type === "textResponse" && field.saveAs === "POSTAL_CODE",
    );
    const countryField = formFields.find(
      (field) =>
        field.type === "textResponse" &&
        field.saveAs === ("COUNTRY" as SaveAsType),
    );
    const stateField = formFields.find(
      (field) =>
        field.type === "textResponse" &&
        field.saveAs === ("STATE" as SaveAsType),
    );

    const notes = formFields
      .map((field) => {
        if (field.type === "fileUpload") {
          return `${field.label}: ${fileNames?.find((file) => file.id === field.id)?.fileIds.join(", ")}`;
        }
        return `${field.label}: ${formData?.[field.id]}`;
      })
      .join("\n");

    const { items, currency, item_count, total_weight, total_price } = cart;
    const shipping =
      shippingRates.find((rate) => rate.code === method) || shippingRates[0];

    return {
      items: items.map(
        ({
          id,
          quantity,
          discounts,
          discounted_price,
          original_price,
          product_id,
        }) => ({
          id,
          quantity,
          discounts,
          discounted_price,
          original_price,
          product_id,
        }),
      ),
      currency,
      shopifyCurrencyRate: +window.Shopify.currency.rate,
      customer: window.sb2bGlData?.customer,
      item_count,
      total_weight,
      total_price,
      shipping,
      notes,

      firstName: formData?.[firstNameField?.id],
      lastName: formData?.[lastNameField?.id],
      address: formData?.[addressField?.id],
      apartment: formData?.apartment || "",
      city: formData?.[cityField?.id],
      postalCode: formData?.[postalCodeField?.id],
      country: formData?.[countryField?.id],
      province: formData?.[stateField?.id],
      useShippingAsBilling: formData?.useShippingAsBilling || true,
      billingFirstName: formData?.[firstNameField?.id],
      billingLastName: formData?.[lastNameField?.id],
      billingAddress: formData?.[addressField?.id],
      billingApartment: formData?.apartment || "",
      billingCity: formData?.[cityField?.id],
      billingPostalCode: formData?.[postalCodeField?.id],
      billingCountry: formData?.[countryField?.id],
      billingProvince: formData?.[stateField?.id],

      // Include uploaded file IDs
      uploadedFileIds: uploadedFileIds,
    };
  };

  const handleCreateDraftOrder = async (
    fileNames: { id: string; fileIds: string[] }[],
    method?: string,
  ) => {
    let payload = null;
    if (shippingRates.length === 0) {
      const { shippingRatesResult } = await fetchShippingRates(formData);
      setShippingRates(shippingRatesResult);
      payload = prepareRequestPayload(
        shippingRatesResult,
        method,
        formFields,
        fileNames,
      );
    } else {
      if (!formData.shippingMethod) {
        handleInputChange("shippingMethod", shippingRates[0].code);
      }
      payload = prepareRequestPayload(
        shippingRates,
        method,
        formFields,
        fileNames,
      );
    }

    const response = await fetch("/apps/snap-b2b/netterms/create", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    const data = await response.json();
    return data;
  };

  const handleCalculateDraftOrder = async (method?: string) => {
    let hasShippingRatesResult = false;
    let payload = null;
    if (shippingRates.length === 0) {
      const { shippingRatesResult, hasShippingRates } =
        await fetchShippingRates(formData);
      setShippingRates(shippingRatesResult);
      hasShippingRatesResult = hasShippingRates;
      payload = prepareRequestPayload(shippingRatesResult, method, formFields);
    } else {
      hasShippingRatesResult = true;
      if (!formData.shippingMethod) {
        handleInputChange("shippingMethod", shippingRates[0].code);
      }
      payload = prepareRequestPayload(shippingRates, method, formFields);
    }

    const response = await fetch("/apps/snap-b2b/netterms/caculate", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    const data = await response.json();

    setCalculatedDraftOrder(data.calculatedDraftOrder);
    return { hasShippingRatesResult };
  };

  const handleFileUploads = async () => {
    // Collect all files from form data

    const formFieldsTypeFiles = formFields.filter(
      (field) => field.type === "fileUpload",
    );

    const formFieldFilesWithId = formFieldsTypeFiles.map((field) => {
      return {
        id: field.id,
        files: formData[field.id],
      };
    });

    const result = [];

    for (let i = 0; i < formFieldFilesWithId?.length; i++) {
      const field = formFieldFilesWithId[i];
      const allFiles = field.files;
      let fieldNames = [];
      if (Array.isArray(allFiles) && allFiles.length > 0) {
        setIsUploadingFiles(true);
        setFileUploadError(""); // Clear previous errors
        try {
          const fileIds = await uploadFiles(allFiles);
          setUploadedFileIds(fileIds);
          fieldNames = fileIds;
        } catch (error) {
          console.error("File upload failed:", error);
          const errorMessage =
            error instanceof Error ? error.message : "File upload failed";
          setFileUploadError(errorMessage);
          throw error;
        } finally {
          setIsUploadingFiles(false);
        }
      }
      result.push({
        id: field.id,
        fileIds: fieldNames,
      });
    }

    return result;

    // Object.keys(formData).forEach((key) => {
    //   const value = formData[key];
    //   if (
    //     Array.isArray(value) &&
    //     value.length > 0 &&
    //     value[0] instanceof File
    //   ) {
    //     allFiles.push(...value);
    //   }
    // });

    // let fieldNames = [];

    // if (allFiles.length > 0) {
    //   setIsUploadingFiles(true);
    //   setFileUploadError(""); // Clear previous errors
    //   try {
    //     const fileIds = await uploadFiles(allFiles);
    //     setUploadedFileIds(fileIds);
    //     fieldNames = fileIds;
    //   } catch (error) {
    //     console.error("File upload failed:", error);
    //     const errorMessage =
    //       error instanceof Error ? error.message : "File upload failed";
    //     setFileUploadError(errorMessage);
    //     throw error;
    //   } finally {
    //     setIsUploadingFiles(false);
    //   }
    // }
    // return fieldNames;
  };
  const handleContinue = async () => {
    const isValid = handleValidateForm();

    if (isValid) {
      setIsContinueLoading(true);
      try {
        // Upload files first if any
        // await handleFileUploads();
        const { hasShippingRatesResult } = await handleCalculateDraftOrder();
        if (!hasShippingRatesResult) {
          setCurrentStep(1);
          return;
        }
        setCurrentStep(2);
      } catch (error) {
        console.error("Error calculating draft order:", error);
      } finally {
        setIsContinueLoading(false);
      }
    } else {
      console.log("Form validation failed, errors:", errors);
    }
  };

  const handleBack = () => {
    setCurrentStep(1);
  };

  const handleSubmit = async () => {
    if (!handleValidateForm()) {
      return;
    }

    setIsSubmitting(true);
    try {
      // Upload files first if not already uploaded
      // if (uploadedFileIds.length === 0) {
      const fieldNames = await handleFileUploads();
      // }
      const response = await handleCreateDraftOrder(fieldNames);
      if (response && response.orderName) {
        setOrderNumber(response.orderName);
      }
      setCurrentStep(3);
    } catch (error) {
      console.error("Error submitting form:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const handleEditShipping = () => {
    setCurrentStep(1);
  };

  const handleCloseSuccessModal = () => {
    onClose();
    // Redirect to cart/clear after closing the success modal
    window.location.href = `${document.location.origin}${window.Shopify.routes.root}cart/clear`;
  };

  const handleShippingMethodChange = async (method: string) => {
    setFormData((prev) => ({
      ...prev,
      shippingMethod: method,
    }));
    setIsShippingMethodLoading(true);
    try {
      await handleCalculateDraftOrder(method);
    } catch (error) {
      console.error(
        "Error calculating draft order for shipping method:",
        error,
      );
    } finally {
      setIsShippingMethodLoading(false);
    }
  };

  // Focus trap for modal
  const modalRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (isOpen && modalRef.current) {
      const focusableElements = modalRef.current.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      const firstElement = focusableElements[0] as HTMLElement;
      const lastElement = focusableElements[
        focusableElements.length - 1
      ] as HTMLElement;

      if (firstElement) {
        firstElement.focus();
      }

      const handleTabKey = (e: KeyboardEvent) => {
        if (e.key === "Tab") {
          if (e.shiftKey) {
            if (document.activeElement === firstElement) {
              e.preventDefault();
              lastElement.focus();
            }
          } else {
            if (document.activeElement === lastElement) {
              e.preventDefault();
              firstElement.focus();
            }
          }
        }
      };

      document.addEventListener("keydown", handleTabKey);
      return () => document.removeEventListener("keydown", handleTabKey);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Render modal to the end of body using Portal
  return createPortal(
    <div
      className="sb2b__netterm-modal-overlay sb2b__netterm-overlay"
      onClick={handleOverlayClick}
    >
      <div
        className={`sb2b__netterm-modal-content sb2b__netterm-content w2-relative w2-flex w2-flex-col w2-gap-[16px] w2-rounded-[0px] ${
          currentStep === 3 ? "!w2-max-w-[650px]" : ""
        }`}
        ref={modalRef}
      >
        {currentStep === 3 ? (
          /* Success Step */
          <NetTermSuccess orderNumber={orderNumber} dueDate={dueDate} />
        ) : (
          /* Form Steps 1 & 2 */
          <form
            className="sb2b__netterm-form sb2b__netterm-form-container"
            onSubmit={handleSubmit}
          >
            <div className="sb2b__netterm-form-grid w2-grid w2-grid-cols-1 lg:w2-grid-cols-[1fr_400px] w2-px-[2px]">
              {/* Left Column - Form Fields */}
              <div className="sb2b__netterm-form-left w2-flex w2-flex-col w2-gap-[16px] w2-p-[32px]">
                {/* Header */}
                <NetTermFormHeader title={getTranslatedText('formName', formName)} />

                <NetTermContactInformation
                  dueDate={dueDate}
                  email={window.sb2bGlData?.customer?.email || ""}
                  name={window.sb2bGlData?.customer?.name || ""}
                />

                <NetTermShippingAddress
                  formFields={formFields}
                  formData={formData}
                  errors={errors}
                  onInputChange={handleInputChange}
                  onFileChange={handleFileChange}
                  shippingMethod={currentStep === 2}
                  onEdit={handleEditShipping}
                  shippingRates={shippingRates}
                  moneyFormat={moneyFormat}
                  selectedShippingMethod={formData.shippingMethod}
                  onShippingMethodChange={handleShippingMethodChange}
                />

                {shippingError && (
                  <div className="sb2b__netterm-shipping-error w2-text-[14px] w2-text-[#dc2626]">
                    {shippingError}
                  </div>
                )}

                {fileUploadError && (
                  <div className="sb2b__netterm-file-upload-error w2-text-[14px] w2-text-[#dc2626] w2-bg-[#fef2f2] w2-p-[12px] w2-rounded-[6px] w2-border w2-border-[#f87171]">
                    <strong>File Upload Error:</strong> {fileUploadError}
                  </div>
                )}

                {isUploadingFiles && (
                  <div className="sb2b__netterm-uploading-files w2-text-[14px] w2-text-[#3b82f6] w2-bg-[#eff6ff] w2-p-[12px] w2-rounded-[6px] w2-border w2-border-[#93c5fd]">
                    <strong>Uploading files...</strong> Please wait while your
                    files are being uploaded.
                  </div>
                )}

                {/* Submit Button */}
                <NetTermSubmitButton
                  currentStep={currentStep}
                  isSubmitting={isSubmitting || isUploadingFiles}
                  isContinueLoading={isContinueLoading || isUploadingFiles}
                  isShippingMethodLoading={isShippingMethodLoading}
                  onContinue={handleContinue}
                  onBack={handleBack}
                  onSubmit={handleSubmit}
                />
              </div>

              {/* Right Column - Order Summary */}
              <NetTermOrderSummary
                cart={cart}
                calculatedDraftOrder={calculatedDraftOrder}
                moneyFormat={moneyFormat}
              />
            </div>
          </form>
        )}

        {/* Close Modal Button */}
        <button
          onClick={currentStep === 3 ? handleCloseSuccessModal : onClose}
          className="sb2b__netterm-close-button w2-absolute w2-top-0 w2-right-0 w2-text-[#00000073] w2-transition-colors w2-p-[8px] w2-mr-[12px] w2-rounded-[8px] w2-bg-bg-none hover:w2-text-[#000000e0] hover:w2-bg-[#0000000f] hover:w2-opacity-100 w2-cursor-pointer w2-opacity-0.7 w2-transition-opacity w2-transition-color w2-transition-background-color w2-transition-duration-250ms"
          aria-label="Close modal"
        >
          <CloseIcon className="sb2b__netterm-close-icon !w2-w-[20px] !w2-h-[20px]" />
        </button>
      </div>
    </div>,
    document.body,
  );
};

export default NetTermForm;
