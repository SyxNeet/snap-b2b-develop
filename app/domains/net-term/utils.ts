import { type NetTermInput } from "./types";

export function createFormItem(id: string) {
  if (id === "text-response") {
    return {
      id: crypto.randomUUID(),
      label: "Text response",
      placeholder: "",
      description: "",
      saveAs: "NOTES",
      columnWidth: "100",
      isRequired: false,
      isHideLabel: false,
      type: "textResponse",
    };
  } else if (id === "paragraph") {
    return {
      id: crypto.randomUUID(),
      label: "Paragraph",
      placeholder: "",
      description: "",
      columnWidth: "100",
      multiline: 3,
      isRequired: false,
      isHideLabel: false,
      type: "paragraph",
      saveAs: "NOTES",
    };
  } else if (id === "multiple-choice") {
    return {
      id: crypto.randomUUID(),
      label: "Multiple choice",
      description: "",
      errorMessage: "You must choice at least one option",
      options: [
        {
          value: "Option 1",
          label: "Option 1",
          isDefaultSelected: true,
        },
        {
          value: "Option 2",
          label: "Option 2",
          isDefaultSelected: false,
        },
        {
          value: "Option 3",
          label: "Option 3",
          isDefaultSelected: false,
        },
      ],
      columnWidth: "100",
      isRequired: false,
      type: "multipleChoice",
    };
  } else if (id === "checkbox") {
    return {
      id: crypto.randomUUID(),
      label: "Checkbox",
      description: "",
      errorMessage: "Please select at least one option",
      options: [
        {
          value: "Option 1",
          label: "Option 1",
          isDefaultSelected: true,
        },
        {
          value: "Option 2",
          label: "Option 2",
          isDefaultSelected: false,
        },
        {
          value: "Option 3",
          label: "Option 3",
          isDefaultSelected: false,
        },
      ],
      columnWidth: "100",
      isRequired: false,
      type: "checkbox",
    };
  } else if (id === "terms-conditions") {
    return {
      id: crypto.randomUUID(),
      type: "termsAndConditions",
      label: "I have read and agree to the terms and conditions",
      errorMessage: "You must agree with the Terms and Conditions",
      columnWidth: "100",
      isRequired: false,
      isCheckedByDefault: false,
    };
  } else if (id === "dropdown") {
    return {
      id: crypto.randomUUID(),
      type: "dropdown",
      label: "Dropdown",
      description: "",
      options: [
        {
          value: "Option 1",
          label: "Option 1",
        },
        {
          value: "Option 2",
          label: "Option 2",
        },
        {
          value: "Option 3",
          label: "Option 3",
        },
      ],
      columnWidth: "100",
      isRequired: false,
    };
  } else {
    return {
      id: crypto.randomUUID(),
      type: "fileUpload",
      label: "File upload",
      description: "",
      isAllowMultiple: false,
      columnWidth: "100",
      isRequired: false,
      isHideLabel: false,
    };
  }
}

export function createNetTermDefaultValues(
  netTerm: NetTermInput | undefined,
  netTermCount: number = 0,
): any {
  return {
    name: netTerm?.name ?? `Net term #${netTermCount + 1}`,
    priority: netTerm?.priority ?? undefined,
    applyCustomerOptions:
      netTerm?.applyCustomerOptions ?? ("LOGGED_IN_CUSTOMERS" as any),
    applyCustomerValue: netTerm?.applyCustomerValue ?? null,
    applyProductOption: netTerm?.applyProductOption ?? "ALL_PRODUCTS",
    applyProductValue: netTerm?.applyProductValue ?? null,
    conditionType: netTerm?.conditionType ?? "MIN_ORDER_AMOUNT",
    conditionValue: netTerm?.conditionValue
      ? Number(netTerm?.conditionValue)
      : 0,
    applyNetTermWithinOption:
      netTerm?.applyNetTermWithinOption ?? "DUE_ON_RECEIPT",
    applyNetTermWithinValue: netTerm?.applyNetTermWithinValue ?? null,
    isAutoAddTagOrders: netTerm?.isAutoAddTagOrders ?? false,
    isAutoSendInvoice: netTerm?.isAutoSendInvoice ?? false,
    formName: netTerm?.formName ?? "Check out with Net term",
    formFields: netTerm?.formFields ?? [
      {
        id: "eba9120c-60c6-4ab3-98f0-9e263d3cba97",
        type: "textResponse",
        label: "First name",
        saveAs: "FIRST_NAME",
        isRequired: false,
        columnWidth: "50",
        description: "",
        isHideLabel: false,
        placeholder: "",
      },
      {
        id: "6ff08eac-e98c-4d0f-86ca-10a58d2b4a06",
        type: "textResponse",
        label: "Last name",
        saveAs: "LAST_NAME",
        isRequired: true,
        columnWidth: "50",
        description: "",
        isHideLabel: false,
        placeholder: "",
      },
      {
        id: "ebaaecee-c41e-4771-99bf-210a58d2b4a0",
        type: "textResponse",
        label: "Email",
        saveAs: "EMAIL",
        isRequired: true,
        columnWidth: "100",
        description: "",
        isHideLabel: false,
        placeholder: "",
      },
      {
        id: "ebaaecee-c41e-4771-99bf-310d108d00c0",
        type: "textResponse",
        label: "Company",
        saveAs: "COMPANY",
        isRequired: false,
        columnWidth: "100",
        description: "",
        isHideLabel: false,
        placeholder: "",
      },
      {
        id: "97ea1efb-5bd8-4dbf-9cfd-d49796bef340",
        type: "textResponse",
        label: "Address",
        saveAs: "ADDRESS",
        isRequired: true,
        columnWidth: "100",
        description: "",
        isHideLabel: false,
        placeholder: "",
      },
      {
        id: "7811b6df-77c1-4b0d-b508-2a34d7bc8ce0",
        type: "textResponse",
        label: "City",
        saveAs: "CITY",
        isRequired: true,
        columnWidth: "50",
        description: "",
        isHideLabel: false,
        placeholder: "",
      },
      {
        id: "8f201b96-bebe-4e9f-b8dd-e8b3c344da0c",
        type: "textResponse",
        label: "Postal code",
        saveAs: "POSTAL_CODE",
        isRequired: true,
        columnWidth: "50",
        description: "",
        isHideLabel: false,
        placeholder: "",
      },
      {
        id: "e0408000-cdeb-4d66-b2d6-03998a2d4862",
        type: "textResponse",
        label: "Country",
        saveAs: "COUNTRY",
        isRequired: true,
        columnWidth: "50",
        description: "",
        isHideLabel: false,
        placeholder: "",
      },
      {
        id: "3811b6df-77c1-4b0d-b508-2a34d7bc8ce1",
        type: "textResponse",
        label: "State",
        saveAs: "STATE",
        isRequired: true,
        columnWidth: "50",
        description: "",
        isHideLabel: false,
        placeholder: "",
      },
    ],
    orderTag: netTerm?.orderTag ?? "",
    status: netTerm?.status ?? "INACTIVE",
  };
}


export function generateRandomString(length = 10) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}
