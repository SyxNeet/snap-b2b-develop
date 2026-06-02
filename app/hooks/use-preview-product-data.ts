import { useState, useEffect } from "react";

export const usePreviewProductData = (
  itemId: string | null,
  itemType: "product" | "collection" | "all-product",
) => {
  const [itemData, setItemData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!itemId && itemType !== "all-product") {
      setItemData(null);
      return;
    }

    const fetchItemDetails = async () => {
      setIsLoading(true);
      try {
        let endpoint: string;
        let url: string;

        if (itemType === "product") {
          endpoint = "/api/shop/products";
          url = `${endpoint}?id=${itemId}`;
        } else if (itemType === "collection") {
          endpoint = "/api/shop/collections";
          url = `${endpoint}?id=${itemId}`;
        } else if (itemType === "all-product") {
          endpoint = "/api/shop/first-product";
          url = endpoint;
        } else {
          throw new Error(`Unknown item type: ${itemType}`);
        }

        const response = await fetch(url);

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const itemData = await response.json();
        setItemData(itemData);
      } catch (error) {
        console.error(`Error fetching ${itemType} details:`, error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchItemDetails();
  }, [itemId, itemType]);

  return { itemData, isLoading };
};
