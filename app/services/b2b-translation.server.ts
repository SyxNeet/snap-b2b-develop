import prisma from "~/services/db.server";

export async function getB2BTranslationData(shop: string) {
  try {
    const translationData = await prisma.b2BTranslation.findMany({
      where: { shop },
      orderBy: { createdAt: "desc" },
      take: 1,
    });

    return translationData;
  } catch (error) {
    console.error("Error fetching B2B translation data:", error);
    return [];
  }
}

// New functions for TranslationData model (for registration forms and other resources)
export async function getTranslationData(
  shop: string,
  resourceId: string,
  resourceType: string,
) {
  try {
    // First try to get from new TranslationData table
    const translationData = await prisma.translationData.findUnique({
      where: {
        shop_resourceId_resourceType: {
          shop,
          resourceId,
          resourceType,
        },
      },
    });

    if (translationData) {
      return translationData;
    }

    // If not found in new table, check old B2BTranslation table for backward compatibility
    // This handles the case where translations were saved before the new table was created
  } catch (error) {
    console.error("Error fetching translation data:", error);
    return null;
  }
}

export async function upsertB2BTranslationData(data: any, shop: string) {
  try {
    if (!data || typeof data !== "object") {
      throw new Error("Invalid data format");
    }

    const existingData = await prisma.b2BTranslation.findFirst({
      where: { shop },
    });

    if (existingData) {
      const updatedData = await prisma.b2BTranslation.update({
        where: { id: existingData.id },
        data: {
          language: data.language,
          translations: data.translations,
          updatedAt: new Date(),
        },
      });
      return updatedData;
    } else {
      const newData = await prisma.b2BTranslation.create({
        data: {
          shop,
          language: data.language,
          translations: data.translations,
        },
      });
      return newData;
    }
  } catch (error) {
    console.error("Error upserting B2B translation data:", error);
    throw error;
  }
}

export async function upsertTranslationData(
  data: any,
  shop: string,
  resourceId: string,
  resourceType: string,
) {
  try {
    if (!data || typeof data !== "object") {
      throw new Error("Invalid data format");
    }

    const existingData = await prisma.translationData.findUnique({
      where: {
        shop_resourceId_resourceType: {
          shop,
          resourceId,
          resourceType,
        },
      },
    });

    if (existingData) {
      const updatedData = await prisma.translationData.update({
        where: { id: existingData.id },
        data: {
          language: data.language,
          translations: data.translations,
          updatedAt: new Date(),
        },
      });
      return updatedData;
    } else {
      const newData = await prisma.translationData.create({
        data: {
          shop,
          resourceId,
          resourceType,
          language: data.language,
          translations: data.translations,
        },
      });
      return newData;
    }
  } catch (error) {
    console.error("Error upserting translation data:", error);
    throw error;
  }
}

// Helper function to get app installation ID for metafields
export async function getAppInstallId(graphql: any) {
  try {
    const response = await graphql(`
      #graphql
      query {
        currentAppInstallation {
          id
        }
      }
    `);
    const data = await response.json();
    return data.data?.currentAppInstallation?.id;
  } catch (error) {
    console.error("Error getting app install ID:", error);
    throw error;
  }
}

// Function to save translation data to Shopify metafields with resource-specific keys
export async function upsertB2BMetafieldTranslate(
  graphql: any,
  resourceId: string,
  resourceType: string,
  setting: string,
) {
  try {
    // Get shop ID instead of app installation ID to make metafields accessible from Liquid
    const shopResponse = await graphql(`
      #graphql
      query {
        shop {
          id
        }
      }
    `);

    const data = await shopResponse.json();
    const shopId = data.data?.shop?.id;

    if (!shopId) {
      throw new Error("Could not get shop ID");
    }

    const response = await graphql(
      `
        #graphql
        mutation MetafieldsSet($metafields: [MetafieldsSetInput!]!) {
          metafieldsSet(metafields: $metafields) {
            metafields {
              id
              key
              namespace
              value
            }
            userErrors {
              field
              message
              code
            }
          }
        }
      `,
      {
        variables: {
          metafields: [
            {
              namespace: "b2b_setting",
              key: `${resourceId}_${resourceType}`,
              type: "json",
              value: setting,
              ownerId: shopId,
            },
          ],
        },
      },
    );

    if (response.data?.metafieldsSet?.userErrors?.length > 0) {
      console.error(
        "Metafield errors:",
        response.data.metafieldsSet.userErrors,
      );
      throw new Error(
        "Failed to save metafield: " +
          response.data.metafieldsSet.userErrors[0].message,
      );
    }

    return response.data?.metafieldsSet?.metafields?.[0];
  } catch (error) {
    console.error("Error upserting B2B metafield translate:", error);
    throw error;
  }
}

// Function to get all registration form IDs for translation management
export async function getRegistrationFormIds(shop: string) {
  try {
    const forms = await prisma.registrationForm.findMany({
      where: { shop },
      select: { id: true },
      orderBy: { id: "asc" },
    });

    return forms.map((form) => form.id.toString());
  } catch (error) {
    console.error("Error getting registration form IDs:", error);
    return [];
  }
}

// Function to update the list of registration form IDs in metafield
export async function updateRegistrationFormIdsMetafield(
  shop: string,
  graphql: any,
) {
  try {
    const formIds = await getRegistrationFormIds(shop);

    // Get shop ID instead of app installation ID
    const shopResponse = await graphql(`
      #graphql
      query {
        shop {
          id
        }
      }
    `);

    const data = await shopResponse.json();
    const shopId = data.data?.shop?.id;

    if (!shopId) {
      throw new Error("Could not get shop ID");
    }

    const response = await graphql(
      `
        #graphql
        mutation MetafieldsSet($metafields: [MetafieldsSetInput!]!) {
          metafieldsSet(metafields: $metafields) {
            metafields {
              id
              key
              namespace
              value
            }
            userErrors {
              field
              message
              code
            }
          }
        }
      `,
      {
        variables: {
          metafields: [
            {
              namespace: "b2b_setting",
              key: "registration_form_ids",
              type: "json",
              value: JSON.stringify(formIds),
              ownerId: shopId,
            },
          ],
        },
      },
    );

    if (response.data?.metafieldsSet?.userErrors?.length > 0) {
      console.error(
        "Metafield errors:",
        response.data.metafieldsSet.userErrors,
      );
      throw new Error(
        "Failed to update registration form IDs metafield: " +
          response.data.metafieldsSet.userErrors[0].message,
      );
    }

    return response.data?.metafieldsSet?.metafields?.[0];
  } catch (error) {
    console.error("Error updating registration form IDs metafield:", error);
    throw error;
  }
}

// Function to delete translation metafield for a specific resource
export async function deleteB2BMetafieldTranslate(
  graphql: any,
  resourceId: string,
  resourceType: string,
) {
  try {
    // Get shop ID instead of app installation ID
    const shopResponse = await graphql(`
      #graphql
      query {
        shop {
          id
        }
      }
    `);

    const data = await shopResponse.json();
    const shopId = data.data?.shop?.id;

    if (!shopId) {
      throw new Error("Could not get shop ID");
    }

    const response = await graphql(
      `
        #graphql
        mutation MetafieldsDelete($metafields: [MetafieldIdentifierInput!]!) {
          metafieldsDelete(metafields: $metafields) {
            deletedMetafields {
              key
              namespace
              ownerId
            }
            userErrors {
              field
              message
            }
          }
        }
      `,
      {
        variables: {
          metafields: [
            {
              ownerId: shopId,
              namespace: "b2b_setting",
              key: `${resourceId}_${resourceType}`,
            },
          ],
        },
      },
    );   
     if (response.data?.metafieldsDelete?.userErrors?.length > 0) {
      console.error(
        "Metafield delete errors:",
        response.data.metafieldsDelete.userErrors,
      );
      throw new Error(
        "Failed to delete metafield: " +
          response.data.metafieldsDelete.userErrors[0].message,
      );
    }

    return response.data?.metafieldsDelete?.deletedMetafields?.[0]?.key;
  } catch (error) {
    console.error("Error deleting B2B metafield translate:", error);
    throw error;
  }
}

// Function to get all translation data from Shopify metafields
export async function getAllB2BMetafieldTranslate(graphql: any) {
  try {
    // Get shop ID instead of app installation ID
    const shopResponse = await graphql(`
      #graphql
      query {
        shop {
          id
        }
      }
    `);

    const shopId = shopResponse.data?.shop?.id;

    if (!shopId) {
      return null;
    }

    const response = await graphql(
      `
        #graphql
        query GetShopMetafields($ownerId: ID!) {
          shop(id: $ownerId) {
            metafields(first: 100, namespace: "b2b_setting") {
              edges {
                node {
                  id
                  key
                  value
                  type
                }
              }
            }
          }
        }
      `,
      {
        variables: {
          ownerId: shopId,
        },
      },
    );

    const metafields = response.data?.shop?.metafields?.edges || [];
    const translationData: Record<string, any> = {};

    // Process all translation metafields
    metafields.forEach((edge: any) => {
      const { key, value } = edge.node;

      // Check if this is a registration form translation metafield
      if (key.includes("_registration_form")) {
        try {
          const parsedValue = JSON.parse(value);
          if (parsedValue && typeof parsedValue === "object") {
            translationData[key] = parsedValue;
          }
        } catch (parseError) {
          console.error(`Error parsing metafield ${key}:`, parseError);
        }
      }
    });

    return translationData;
  } catch (error) {
    console.error("Error getting all B2B metafield translate:", error);
    return null;
  }
}

// Function to get specific translation data for a resource
export async function getB2BMetafieldTranslateByResource(
  graphql: any,
  resourceId: string,
  resourceType: string,
) {
  try {
    // Get shop ID instead of app installation ID
    const shopResponse = await graphql(`
      #graphql
      query {
        shop {
          id
        }
      }
    `);

    const shopId = shopResponse.data?.shop?.id;

    if (!shopId) {
      return null;
    }

    const response = await graphql(
      `
        #graphql
        query GetShopMetafield($ownerId: ID!) {
          shop(id: $ownerId) {
            metafield(namespace: "b2b_setting", key: "${resourceId}_${resourceType}") {
              id
              key
              value
              type
            }
          }
        }
      `,
      {
        variables: {
          ownerId: shopId,
        },
      },
    );

    const metafield = response.data?.shop?.metafield;

    if (metafield?.value) {
      try {
        return JSON.parse(metafield.value);
      } catch (parseError) {
        console.error("Error parsing metafield value:", parseError);
        return null;
      }
    }

    return null;
  } catch (error) {
    console.error("Error getting B2B metafield translate by resource:", error);
    return null;
  }
}

// Legacy function for backward compatibility (deprecated)
export async function getB2BMetafieldTranslate(graphql: any) {
  console.warn(
    "getB2BMetafieldTranslate is deprecated. Use getAllB2BMetafieldTranslate instead.",
  );
  // Get shop ID instead of app installation ID for backward compatibility
  const shopResponse = await graphql(`
    #graphql
    query {
      shop {
        id
      }
    }
  `);

  const shopId = shopResponse.data?.shop?.id;

  if (!shopId) {
    return null;
  }

  const response = await graphql(
    `
      #graphql
      query GetShopMetafields($ownerId: ID!) {
        shop(id: $ownerId) {
          metafields(first: 100, namespace: "b2b_setting") {
            edges {
              node {
                id
                key
                value
                type
              }
            }
          }
        }
      }
    `,
    {
      variables: {
        ownerId: shopId,
      },
    },
  );

  const metafields = response.data?.shop?.metafields?.edges || [];
  const translateMetafield = metafields.find(
    (edge: any) => edge.node.key === "translate",
  );

  if (translateMetafield?.node?.value) {
    try {
      return JSON.parse(translateMetafield.node.value);
    } catch (parseError) {
      console.error("Error parsing metafield value:", parseError);
      return null;
    }
  }

  return null;
}

export async function deleteTranslationData(
  shop: string,
  resourceId: string,
  resourceType: string,
) {
  try {
    const deletedData = await prisma.translationData.deleteMany({
      where: {
        shop,
        resourceId,
        resourceType,
      },
    });

    return deletedData;
  } catch (error) {
    console.error("Error deleting translation data:", error);
    throw error;
  }
}

// Translation helper functions for frontend use
export function getTranslatedText(
  text: string,
  textType: string,
  fieldPath: string,
  currentLanguage: string,
  translationData: Record<string, any>,
  resourceId?: string,
  resourceType?: string,
): string {
  if (!text || !translationData) return text;

  try {
    // If current language is the primary/default language, return original text
    if (currentLanguage === "Default" || !currentLanguage) {
      return text;
    }

    // Get translations for the current language
    const languageTranslations = translationData[currentLanguage];

    if (!languageTranslations) {
      console.warn(`No translations found for language: ${currentLanguage}`);
      return text; // Fallback to original text
    }

    let translatedText = text;

    // Check form texts first
    if (textType === "formText" && languageTranslations.formTexts) {
      const formTexts = languageTranslations.formTexts;
      const fieldName = fieldPath.split(".").pop(); // Get the last part of the path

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
        default:
          translatedText = text;
      }
    }

    // Check questions if no match in form texts
    if (textType === "question" && languageTranslations.questions) {
      const questions = languageTranslations.questions;
      const pathParts = fieldPath.split(".");

      // Find question by ID and field path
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

    // Return translated text or fallback to original
    return translatedText;
  } catch (error) {
    console.error("Error translating text:", error);
    return text; // Fallback to original text on error
  }
}

// Helper function to create translation mapping for efficient lookups
export function createTranslationMapping(translationData: Record<string, any>) {
  const mapping: Record<string, Record<string, string>> = {};

  if (!translationData || typeof translationData !== "object") {
    return mapping;
  }

  // Create mapping for each language
  Object.keys(translationData).forEach((language) => {
    if (language === "Default") return;

    const langData = translationData[language];
    mapping[language] = {};

    // Map form texts
    if (langData.formTexts) {
      Object.entries(langData.formTexts).forEach(([key, value]) => {
        if (value && typeof value === "string") {
          mapping[language][`formTexts.${key}`] = value;
        }
      });
    }

    // Map question fields
    if (langData.questions) {
      langData.questions.forEach((question: any) => {
        if (question.id && question.config) {
          Object.entries(question.config).forEach(([key, value]) => {
            if (value && typeof value === "string") {
              mapping[language][`question.${question.id}.${key}`] = value;
            }
          });
        }
      });
    }
  });

  return mapping;
}

// Enhanced translation function using mapping for better performance
export function getTranslatedTextFromMapping(
  text: string,
  textType: string,
  fieldPath: string,
  currentLanguage: string,
  translationMapping: Record<string, Record<string, string>>,
): string {
  if (!text || !currentLanguage || currentLanguage === "Default") {
    return text;
  }

  const languageMapping = translationMapping[currentLanguage];
  if (!languageMapping) {
    return text;
  }

  // Create lookup key
  let lookupKey = "";
  if (textType === "formText") {
    lookupKey = `formTexts.${fieldPath.split(".").pop()}`;
  } else if (textType === "question") {
    const pathParts = fieldPath.split(".");
    lookupKey = `question.${pathParts[pathParts.length - 2]}.${pathParts[pathParts.length - 1]}`;
  }

  return languageMapping[lookupKey] || text;
}

// Helper function to get all available languages from translation data
export function getAvailableLanguages(
  translationData: Record<string, any>,
): string[] {
  if (!translationData || typeof translationData !== "object") {
    return ["Default"];
  }

  return Object.keys(translationData).filter((lang) => lang !== "Default");
}

// Helper function to check if language has complete translation
export function hasCompleteTranslation(
  language: string,
  translationData: Record<string, any>,
  requiredFields?: string[],
): boolean {
  if (!translationData || !translationData[language]) {
    return false;
  }

  const langData = translationData[language];

  // Check if form texts are translated
  if (langData.formTexts) {
    const formTexts = langData.formTexts;
    if (requiredFields) {
      for (const field of requiredFields) {
        if (!formTexts[field]) {
          return false;
        }
      }
    }
  }

  return true;
}
