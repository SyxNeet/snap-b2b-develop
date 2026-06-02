// Storage abstraction layer for pricing import data
// Uses IndexedDB (via idb-keyval) for large datasets with fallback to sessionStorage

import { get, set, del } from "idb-keyval";
import type {
  ParsedRow,
  ColumnMapping,
  ValidationResult,
  ImportResult,
  ValidationSummary,
  AutoMappingData,
} from "../interfaces/import-pricing";

// Storage keys
const PRICING_DATA_KEY = "snap-b2b-pricing-import-data";
const CAMPAIGN_INFO_KEY = "snap-b2b-pricing-campaign-info";

// Data stored in IndexedDB/sessionStorage
export interface StoredPricingData {
  headers: string[];
  data: ParsedRow[];
  fileName: string;
  mapping?: ColumnMapping;
  autoMappingData?: AutoMappingData;
  validationResults?: ValidationResult[];
  validationSummary?: ValidationSummary;
  importResult?: ImportResult;
  timestamp: number; // For cleanup
}

export interface StoredCampaignInfo {
  mode: "new" | "existing";
  campaignName?: string;
  priority?: number;
  campaignId?: number;
  override?: boolean;
  timestamp: number;
}

// Storage strategy: try IndexedDB first, fallback to sessionStorage
let storageStrategy: "indexeddb" | "sessionstorage" = "indexeddb";

// Check if IndexedDB is available and working

async function checkIndexedDBAvailable(): Promise<boolean> {
  try {
    await set("test-key", "test-value");
    await del("test-key");
    return true;
  } catch (error) {
    console.warn(
      "IndexedDB not available, falling back to sessionStorage:",
      error,
    );
    return false;
  }
}

// Initialize storage - check availability and set strategy

export async function initStorage(): Promise<void> {
  const available = await checkIndexedDBAvailable();
  storageStrategy = available ? "indexeddb" : "sessionstorage";
}

// Save pricing data to storage

export async function savePricingData(
  data: Partial<StoredPricingData>,
): Promise<void> {
  try {
    // Load existing data and merge
    const existingData = await loadPricingData();
    const mergedData: StoredPricingData = {
      headers: data.headers || existingData?.headers || [],
      data: data.data || existingData?.data || [],
      fileName: data.fileName || existingData?.fileName || "",
      mapping: data.mapping || existingData?.mapping,
      autoMappingData: data.autoMappingData || existingData?.autoMappingData,
      validationResults:
        data.validationResults || existingData?.validationResults,
      validationSummary:
        data.validationSummary || existingData?.validationSummary,
      importResult: data.importResult || existingData?.importResult,
      timestamp: Date.now(),
    };

    if (storageStrategy === "indexeddb") {
      await set(PRICING_DATA_KEY, mergedData);
    } else {
      // Fallback to sessionStorage
      try {
        sessionStorage.setItem(PRICING_DATA_KEY, JSON.stringify(mergedData));
      } catch (error) {
        if (error instanceof Error && error.name === "QuotaExceededError") {
          throw new Error(
            "Storage quota exceeded. Your file is too large. Please try a smaller file or contact support.",
          );
        }
        throw error;
      }
    }
  } catch (error) {
    console.error("Error saving pricing data:", error);
    throw error;
  }
}

// Load pricing data from storage

export async function loadPricingData(): Promise<StoredPricingData | null> {
  try {
    let data: StoredPricingData | null = null;

    if (storageStrategy === "indexeddb") {
      data = (await get(PRICING_DATA_KEY)) || null;
    } else {
      const storedData = sessionStorage.getItem(PRICING_DATA_KEY);
      if (storedData) {
        data = JSON.parse(storedData);
      }
    }

    return data;
  } catch (error) {
    console.error("Error loading pricing data:", error);
    return null;
  }
}

// Clear pricing data from storage

export async function clearPricingData(): Promise<void> {
  try {
    if (storageStrategy === "indexeddb") {
      await del(PRICING_DATA_KEY);
    } else {
      sessionStorage.removeItem(PRICING_DATA_KEY);
    }
  } catch (error) {
    console.error("Error clearing pricing data:", error);
  }
}

// Save campaign info to storage

export async function saveCampaignInfo(
  info: Omit<StoredCampaignInfo, "timestamp">,
): Promise<void> {
  try {
    const data: StoredCampaignInfo = {
      ...info,
      timestamp: Date.now(),
    };

    if (storageStrategy === "indexeddb") {
      await set(CAMPAIGN_INFO_KEY, data);
    } else {
      sessionStorage.setItem(CAMPAIGN_INFO_KEY, JSON.stringify(data));
    }
  } catch (error) {
    console.error("Error saving campaign info:", error);
    throw error;
  }
}

// Load campaign info from storage

export async function loadCampaignInfo(): Promise<StoredCampaignInfo | null> {
  try {
    let data: StoredCampaignInfo | null = null;

    if (storageStrategy === "indexeddb") {
      data = (await get(CAMPAIGN_INFO_KEY)) || null;
    } else {
      const storedData = sessionStorage.getItem(CAMPAIGN_INFO_KEY);
      if (storedData) {
        data = JSON.parse(storedData);
      }
    }

    return data;
  } catch (error) {
    console.error("Error loading campaign info:", error);
    return null;
  }
}

// Clear campaign info from storage

export async function clearCampaignInfo(): Promise<void> {
  try {
    if (storageStrategy === "indexeddb") {
      await del(CAMPAIGN_INFO_KEY);
    } else {
      sessionStorage.removeItem(CAMPAIGN_INFO_KEY);
    }
  } catch (error) {
    console.error("Error clearing campaign info:", error);
  }
}

// Clear all import data (both pricing and campaign)

export async function clearAllImportData(): Promise<void> {
  await Promise.all([clearPricingData(), clearCampaignInfo()]);
}

// Get storage size estimate (only approximate for IndexedDB)

export async function getStorageSize(): Promise<{
  sizeKB: number;
  strategy: string;
}> {
  try {
    const data = await loadPricingData();
    const campaignInfo = await loadCampaignInfo();

    const jsonSize = JSON.stringify({ data, campaignInfo }).length;
    const sizeKB = Math.round(jsonSize / 1024);

    return { sizeKB, strategy: storageStrategy };
  } catch (error) {
    return { sizeKB: 0, strategy: storageStrategy };
  }
}

// Cleanup old data (older than 24 hours)

export async function cleanupOldData(): Promise<void> {
  try {
    const data = await loadPricingData();
    if (data && data.timestamp) {
      const ageHours = (Date.now() - data.timestamp) / (1000 * 60 * 60);
      if (ageHours > 24) {
        await clearAllImportData();
      }
    }
  } catch (error) {
    console.error("Error during cleanup:", error);
  }
}

// Save validation results incrementally (for chunked processing)

export async function appendValidationResults(
  newResults: ValidationResult[],
): Promise<void> {
  try {
    const existingData = await loadPricingData();
    if (!existingData) {
      throw new Error("No pricing data found to append validation results");
    }

    const existingResults = existingData.validationResults || [];
    const mergedResults = [...existingResults, ...newResults];

    await savePricingData({
      validationResults: mergedResults,
    });
  } catch (error) {
    console.error("Error appending validation results:", error);
    throw error;
  }
}

// Update validation summary

export async function updateValidationSummary(
  summary: ValidationSummary,
): Promise<void> {
  try {
    await savePricingData({
      validationSummary: summary,
    });
  } catch (error) {
    console.error("Error updating validation summary:", error);
    throw error;
  }
}

// Check if there's existing import data

export async function hasExistingImportData(): Promise<boolean> {
  const data = await loadPricingData();
  return data !== null && data.data.length > 0;
}
