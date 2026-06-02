/**
 * Hook for storage initialization
 */

import { useEffect } from "react";
import { initStorage } from "~/utils/pricing-import/storage";

/**
 * Hook for initializing IndexedDB storage on mount
 */
export function useStorageInit() {
  useEffect(() => {
    const init = async () => {
      try {
        await initStorage();
      } catch (error) {
        console.error("Failed to initialize storage:", error);
      }
    };

    init();
  }, []);
}
