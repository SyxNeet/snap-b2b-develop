import { useCallback, useState } from "react";
import { debounce } from "~/lib/utils";

export interface Customers {
  edges: Edge[];
  pageInfo: PageInfo;
}
interface PageInfo {
  hasNextPage: boolean;
  endCursor: string;
}
interface Edge {
  cursor: string;
  node: Node;
}
interface Node {
  id: string;
  displayName: string;
  defaultEmailAddress: DefaultEmailAddress;
}
interface DefaultEmailAddress {
  emailAddress: string;
}

export const useShopifyCustomers = () => {
  const [isFirstLoad, setIsFirstLoad] = useState(true);
  const [customers, setCustomers] = useState<Customers["edges"]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [pageInfo, setPageInfo] = useState<PageInfo | null>(null);
  const [searchValue, setSearchValue] = useState("");

  const getCustomers = async (params: {
    first: number;
    after?: string | null;
    before?: string | null;
    query?: string | null;
    reset?: boolean;
  }) => {
    // Prevent multiple concurrent API calls
    if (isLoading) {
      return;
    }

    setIsLoading(true);
    try {
      const queryParams = new URLSearchParams();
      queryParams.set("first", params.first.toString());
      if (params.after) queryParams.set("after", params.after);
      if (params.before) queryParams.set("before", params.before);
      if (params.query) queryParams.set("query", params.query);

      const response = await fetch(
        `/api/admin/customers?${queryParams.toString()}`,
      );
      const data = await response.json();

      if (data.data?.customers?.edges) {
        // Reset customers for new search, append for pagination
        if (params.reset || (!params.after && !params.before)) {
          setCustomers(data.data.customers.edges);
        } else {
          setCustomers((prev) => [...prev, ...data.data.customers.edges]);
        }

        // Update pagination info
        setPageInfo(data.data.customers.pageInfo);
      }
    } catch (error) {
      console.error("Error fetching customers:", error);
    } finally {
      setIsLoading(false);
      setIsFirstLoad(false);
    }
  };

  const resetCustomers = () => {
    setCustomers([]);
    setPageInfo(null);
    setSearchValue("");
  };

  // Debounced search function
  const debouncedGetCustomers = useCallback(
    debounce((query: string) => {
      getCustomers({
        first: 10,
        query: query || null,
        reset: true,
      });
    }, 300),
    [],
  );

  // Handle search input change
  const handleSearchChange = (value: string) => {
    setSearchValue(value);
    debouncedGetCustomers(value);
  };

  return {
    customers,
    isLoading,
    pageInfo,
    searchValue,
    getCustomers,
    resetCustomers,
    handleSearchChange,
    isFirstLoad,
    setIsFirstLoad,
  };
};
