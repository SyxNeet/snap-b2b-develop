import type {
  MappedRow,
  ValidationResult,
  ValidResult,
} from "../interfaces/import-pricing";

export const VALIDATION_CHUNK_SIZE = 500;
export const IMPORT_CHUNK_SIZE = 2000;
export const DEFAULT_RETRY_ATTEMPTS = 3;
export const DEFAULT_RETRY_DELAY = 1000;

// ===== Interfaces =====

export interface ValidationProgress {
  current: number;
  total: number;
  percentage: number;
  currentChunk: number;
  totalChunks: number;
  status: "validating" | "completed" | "error" | "cancelled";
}

export interface ValidationOptions {
  chunkSize?: number;
  onProgress?: (progress: ValidationProgress) => void;
  onChunkComplete?: (chunkResults: ValidationResult[]) => void;
  retryAttempts?: number;
  retryDelay?: number;
}

export interface ValidationError {
  chunk: number;
  error: string;
  rows: MappedRow[];
}

// Split array into chunks

function chunkArray<T>(array: T[], chunkSize: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < array.length; i += chunkSize) {
    chunks.push(array.slice(i, i + chunkSize));
  }
  return chunks;
}

// Delay helper for retry logic
function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Validate a single chunk with retry logic
async function validateChunk(
  rows: MappedRow[],
  attemptNumber: number = 1,
  maxAttempts: number = 3,
  retryDelay: number = 1000,
): Promise<ValidationResult[]> {
  try {
    const response = await fetch("/api/admin/validate-pricing-import", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ rows }),
    });

    if (!response.ok) {
      const errorData = await response
        .json()
        .catch(() => ({ error: response.statusText }));
      throw new Error(
        errorData.error || `HTTP ${response.status}: ${response.statusText}`,
      );
    }

    const result = await response.json();
    return result.results || [];
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";

    // Retry logic for network errors or 5xx errors
    if (attemptNumber < maxAttempts) {
      console.warn(
        `Validation chunk failed (attempt ${attemptNumber}/${maxAttempts}), retrying in ${retryDelay}ms...`,
        errorMessage,
      );
      await delay(retryDelay);
      return validateChunk(
        rows,
        attemptNumber + 1,
        maxAttempts,
        retryDelay * 2,
      ); // Exponential backoff
    }

    // Max attempts reached, throw error
    throw new Error(
      `Validation failed after ${maxAttempts} attempts: ${errorMessage}`,
    );
  }
}

// Validate rows in chunks with progress tracking

export async function validateInChunks(
  rows: MappedRow[],
  options: ValidationOptions = {},
): Promise<{
  results: ValidationResult[];
  errors: ValidationError[];
  cancelled: boolean;
}> {
  const {
    chunkSize = VALIDATION_CHUNK_SIZE,
    onProgress,
    onChunkComplete,
    retryAttempts = DEFAULT_RETRY_ATTEMPTS,
    retryDelay = DEFAULT_RETRY_DELAY,
  } = options;

  const chunks = chunkArray(rows, chunkSize);
  const totalChunks = chunks.length;
  const allResults: ValidationResult[] = [];
  const errors: ValidationError[] = [];
  let cancelled = false;

  // Create abort controller for cancellation
  const abortController = new AbortController();

  // Expose cancel method globally (can be called from React components)
  (window as any).__cancelValidation = () => {
    cancelled = true;
    abortController.abort();
  };

  try {
    for (let i = 0; i < totalChunks; i++) {
      // Check if cancelled
      if (cancelled || abortController.signal.aborted) {
        if (onProgress) {
          onProgress({
            current: i * chunkSize,
            total: rows.length,
            percentage: Math.round((i / totalChunks) * 100),
            currentChunk: i + 1,
            totalChunks,
            status: "cancelled",
          });
        }
        return { results: allResults, errors, cancelled: true };
      }

      const chunk = chunks[i];
      const chunkStartIndex = i * chunkSize;

      // Report progress - validating
      if (onProgress) {
        onProgress({
          current: chunkStartIndex,
          total: rows.length,
          percentage: Math.round((i / totalChunks) * 100),
          currentChunk: i + 1,
          totalChunks,
          status: "validating",
        });
      }

      try {
        // Validate chunk
        const chunkResults = await validateChunk(
          chunk,
          1,
          retryAttempts,
          retryDelay,
        );
        allResults.push(...chunkResults);

        // Callback after chunk complete
        if (onChunkComplete) {
          onChunkComplete(chunkResults);
        }
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Unknown error";
        console.error(
          `Failed to validate chunk ${i + 1}/${totalChunks}:`,
          errorMessage,
        );

        errors.push({
          chunk: i + 1,
          error: errorMessage,
          rows: chunk,
        });

        // Continue with next chunk (don't fail entire validation)
        // Create placeholder error results for failed chunk
        const errorResults: ValidationResult[] = chunk.map((row) => ({
          valid: false,
          rowIndex: row.rowIndex,
          error: `Validation failed: ${errorMessage}`,
          newPrice: row.newPrice,
        }));
        allResults.push(...errorResults);
      }
    }

    // Report completion
    if (onProgress) {
      onProgress({
        current: rows.length,
        total: rows.length,
        percentage: 100,
        currentChunk: totalChunks,
        totalChunks,
        status: errors.length > 0 ? "error" : "completed",
      });
    }

    return { results: allResults, errors, cancelled: false };
  } finally {
    // Cleanup
    delete (window as any).__cancelValidation;
  }
}

/**
 * Cancel ongoing validation
 */
export function cancelValidation(): void {
  if (typeof window !== "undefined" && (window as any).__cancelValidation) {
    (window as any).__cancelValidation();
  }
}

// Import rows in chunks with progress tracking
export async function importInChunks(
  validResults: ValidResult[],
  importRequest: {
    mode: "new" | "existing";
    campaignName?: string;
    priority?: number;
    campaignId?: number;
    override?: boolean;
  },
  options: {
    chunkSize?: number;
    onProgress?: (progress: {
      current: number;
      total: number;
      percentage: number;
      status: "importing" | "completed" | "error" | "cancelled";
    }) => void;
  } = {},
): Promise<{
  success: number;
  failed: number;
  campaignId?: number;
  errors: any[];
  cancelled: boolean;
}> {
  const { chunkSize = IMPORT_CHUNK_SIZE, onProgress } = options;

  const chunks = chunkArray(validResults, chunkSize);
  const totalChunks = chunks.length;
  let totalSuccess = 0;
  let totalFailed = 0;
  let campaignId = importRequest.campaignId;
  const allErrors: any[] = [];
  let cancelled = false;

  // Create abort controller
  const abortController = new AbortController();
  (window as any).__cancelImport = () => {
    cancelled = true;
    abortController.abort();
  };

  try {
    for (let i = 0; i < totalChunks; i++) {
      // Check cancellation
      if (cancelled || abortController.signal.aborted) {
        if (onProgress) {
          onProgress({
            current: i * chunkSize,
            total: validResults.length,
            percentage: Math.round((i / totalChunks) * 100),
            status: "cancelled",
          });
        }
        return {
          success: totalSuccess,
          failed: totalFailed,
          campaignId,
          errors: allErrors,
          cancelled: true,
        };
      }

      const chunk = chunks[i];
      const isFirstChunk = i === 0;
      const isLastChunk = i === totalChunks - 1;

      // Report progress
      if (onProgress) {
        onProgress({
          current: i * chunkSize,
          total: validResults.length,
          percentage: Math.round((i / totalChunks) * 100),
          status: "importing",
        });
      }

      try {
        const response = await fetch("/api/admin/import-pricing-chunk", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...importRequest,
            campaignId,
            validResults: chunk,
            isFirstChunk,
            isLastChunk,
          }),
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const result = await response.json();

        // Update campaign ID from first chunk
        if (isFirstChunk && result.campaignId) {
          campaignId = result.campaignId;
        }

        totalSuccess += result.successCount || 0;
        totalFailed += result.failed || 0;

        if (result.errors && result.errors.length > 0) {
          allErrors.push(...result.errors);
        }
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Unknown error";
        console.error(
          `Failed to import chunk ${i + 1}/${totalChunks}:`,
          errorMessage,
        );

        totalFailed += chunk.length;
        allErrors.push({
          reason: `Import chunk ${i + 1} failed: ${errorMessage}`,
        });
      }
    }

    // Report completion
    if (onProgress) {
      onProgress({
        current: validResults.length,
        total: validResults.length,
        percentage: 100,
        status: allErrors.length > 0 ? "error" : "completed",
      });
    }

    return {
      success: totalSuccess,
      failed: totalFailed,
      campaignId,
      errors: allErrors,
      cancelled: false,
    };
  } finally {
    delete (window as any).__cancelImport;
  }
}

export function cancelImport(): void {
  if (typeof window !== "undefined" && (window as any).__cancelImport) {
    (window as any).__cancelImport();
  }
}
