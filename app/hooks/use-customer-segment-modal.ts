import { useState } from "react";

export interface Segment {
  id: string;
  name: string;
  creationDate: string;
  lastEditDate: string;
  query: string;
  __typename: string;
}

interface PageInfo {
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  startCursor: string;
  endCursor: string;
  __typename: string;
}

const ITEMS_PER_PAGE = 15;

export const useCustomerSegmentModal = () => {
  const [customerSegmentModalState, setCustomerSegmentModalState] = useState({
    isOpen: false,
    isLoading: false,
    isLoadingMore: false,
    isSearching: false,
    segmentList: [] as Segment[],
    pageInfo: {} as PageInfo,
  });

  const handleBrowseCustomerSegment = async (searchTerm?: string) => {
    document.body.style.overflow = "hidden";

    setCustomerSegmentModalState((prev) => {
      return {
        ...prev,
        isOpen: true,
        isLoading: true,
        segmentList: [],
      };
    });

    const requestBody = {
      variables: {
        first: ITEMS_PER_PAGE,
        last: null,
        before: null,
        after: null,
        reverse: true,
        sortKey: "LAST_EDIT_DATE",
        query: searchTerm ? `name:${searchTerm}` : undefined,
      },
      query: SegmentListQuery,
    };

    const response = await fetch("/api/admin/graphql-v2", {
      method: "post",
      body: JSON.stringify(requestBody),
    });

    const resultData = await response.json();

    if (resultData.success) {
      const segmentList: Segment[] =
        resultData.data?.data?.segments?.edges?.map(({ node }: any) => ({
          ...node,
        }));

      setCustomerSegmentModalState((prev) => ({
        ...prev,
        segmentList: segmentList,
        pageInfo: resultData.data?.data?.segments?.pageInfo,
      }));
    } else {
      shopify.toast.show("Get customer segment fail, please contact support", {
        isError: true,
      });
    }

    setCustomerSegmentModalState((prev) => {
      return {
        ...prev,
        isLoading: false,
      };
    });
  };

  const handleCloseSegmentModal = () => {
    document.body.style.overflow = "auto";
    setCustomerSegmentModalState((prev) => ({
      ...prev,
      isOpen: false,
    }));
  };

  const handleScrollToBottom = async () => {
    if (
      customerSegmentModalState.isLoadingMore ||
      !customerSegmentModalState.pageInfo.hasNextPage
    ) {
      return;
    }

    setCustomerSegmentModalState((prev) => ({
      ...prev,
      isLoadingMore: true,
    }));

    const requestBody = {
      variables: {
        first: ITEMS_PER_PAGE,
        last: null,
        before: null,
        after: customerSegmentModalState.pageInfo.endCursor,
        reverse: true,
        sortKey: "LAST_EDIT_DATE",
        // query: "name:cus",
      },
      query: SegmentListQuery,
    };

    const response = await fetch("/api/admin/graphql-v2", {
      method: "post",
      body: JSON.stringify(requestBody),
    });

    const resultData = await response.json();

    if (resultData.success) {
      const segmentList: Segment[] =
        resultData.data?.data?.segments?.edges?.map(({ node }: any) => ({
          ...node,
        }));

      setCustomerSegmentModalState((prev) => ({
        ...prev,
        segmentList: [...prev.segmentList, ...segmentList],
        pageInfo: resultData.data?.data?.segments?.pageInfo,
        isLoadingMore: false,
      }));
    } else {
      shopify.toast.show(
        "Load more customer segment fail, please contact support",
        {
          isError: true,
        },
      );
    }
  };

  const handleSearchSegment = async (searchTerm: string) => {
    if (searchTerm) {
      setCustomerSegmentModalState((prev) => {
        return {
          ...prev,
          isSearching: true,
        };
      });

      const requestBody = {
        variables: {
          first: ITEMS_PER_PAGE,
          last: null,
          before: null,
          after: null,
          reverse: true,
          sortKey: "LAST_EDIT_DATE",
          query: `name:${searchTerm}`,
        },
        query: SegmentListQuery,
      };

      const response = await fetch("/api/admin/graphql-v2", {
        method: "post",
        body: JSON.stringify(requestBody),
      });

      const resultData = await response.json();

      if (resultData.success) {
        const segmentList: Segment[] =
          resultData.data?.data?.segments?.edges?.map(({ node }: any) => ({
            ...node,
          }));

        setCustomerSegmentModalState((prev) => ({
          ...prev,
          segmentList: segmentList,
          pageInfo: resultData.data?.data?.segments?.pageInfo,
        }));
      } else {
        shopify.toast.show(
          "Search customer segment fail, please contact support",
          {
            isError: true,
          },
        );
      }

      setCustomerSegmentModalState((prev) => {
        return {
          ...prev,
          isSearching: false,
        };
      });
    } else {
      setCustomerSegmentModalState((prev) => {
        return {
          ...prev,
          isSearching: true,
        };
      });

      const requestBody = {
        variables: {
          first: ITEMS_PER_PAGE,
          last: null,
          before: null,
          after: null,
          reverse: true,
          sortKey: "LAST_EDIT_DATE",
        },
        query: SegmentListQuery,
      };

      const response = await fetch("/api/admin/graphql-v2", {
        method: "post",
        body: JSON.stringify(requestBody),
      });

      const resultData = await response.json();

      if (resultData.success) {
        const segmentList: Segment[] =
          resultData.data?.data?.segments?.edges?.map(({ node }: any) => ({
            ...node,
          }));

        setCustomerSegmentModalState((prev) => ({
          ...prev,
          segmentList: segmentList,
          pageInfo: resultData.data?.data?.segments?.pageInfo,
        }));
      } else {
        shopify.toast.show(
          "Get customer segment fail, please contact support",
          {
            isError: true,
          },
        );
      }

      setCustomerSegmentModalState((prev) => {
        return {
          ...prev,
          isSearching: false,
        };
      });
    }
  };

  return {
    customerSegmentModalState,
    handleBrowseCustomerSegment,
    handleCloseSegmentModal,
    handleScrollToBottom,
    handleSearchSegment,
  };
};

const gql = String.raw;

const SegmentListQuery = gql`
  query SegmentList(
    $first: Int
    $last: Int
    $reverse: Boolean
    $sortKey: SegmentSortKeys
    $query: String
    $after: String
    $before: String
  ) {
    segments(
      first: $first
      last: $last
      reverse: $reverse
      sortKey: $sortKey
      query: $query
      after: $after
      before: $before
    ) {
      edges {
        cursor
        node {
          id
          ...SegmentNext
          __typename
        }
        __typename
      }
      pageInfo {
        hasNextPage
        hasPreviousPage
        startCursor
        endCursor
        __typename
      }
      __typename
    }
  }

  fragment SegmentNext on Segment {
    id
    name
    creationDate
    lastEditDate
    query
    __typename
  }
`;
