import {
  useFetcher,
  useLoaderData,
  useNavigate,
  useNavigation,
} from "@remix-run/react";
import { Modal, TitleBar, useAppBridge } from "@shopify/app-bridge-react";
import type { TabProps } from "@shopify/polaris";
import {
  Badge,
  Banner,
  BlockStack,
  Button,
  Card,
  IndexFilters,
  IndexTable,
  InlineStack,
  Text,
  // useBreakpoints,
  useIndexResourceState,
  useSetIndexFiltersMode,
} from "@shopify/polaris";
import {
  AlertTriangleIcon,
  DeleteIcon,
  DuplicateIcon,
  EditIcon,
} from "@shopify/polaris-icons";
import { type Field, useField } from "@shopify/react-form";
import { useCallback, useEffect, useState } from "react";
import "~/styles/IndexTableListFilter.css";
import { getDateTimeInShopTimeZone } from "~/utils/dates";

export interface B2bSetting {
  id: number;
  shop: string;
  name: string;
  priority: number;
  applyCustomerType: string;
  applyCustomerValue: any[];
  applyMarketsType: string;
  applyMarketsValue: any[];
  b2bPricingType: string;
  b2bPricingSetting: B2bPricingSetting;
  applyProductType: string;
  applyProductValue: any[];
  priceDisplayType: string;
  startDate: string;
  endDate: string | null;
  lastStartDate?: string;
  lastEndDate: any;
  createdAt: string;
  updatedAt: string;
}

export interface B2bPricingSetting {
  first: string;
  third: string;
  second: string;
}

export function IndexTablePriceList() {
  const navigate = useNavigate();
  const loaderData = useLoaderData<any>();

  const [idsToDelete, setIdsToDelete] = useState<(number | string)[]>([]);
  const [variantLimitError, setVariantLimitError] = useState<string | null>(
    null,
  );

  const listB2BSetting = loaderData.listB2BSetting ?? [];

  const fetcher = useFetcher<any>();
  const itemStrings = [
    {
      active: "All",
      badge: listB2BSetting?.length.toString(),
    },
    {
      active: "Activated",
      badge: listB2BSetting
        ?.filter((item: any) => filterItems(item, "activated"))
        .length.toString(),
    },
    {
      active: "Deactivated",
      badge: listB2BSetting
        ?.filter((item: any) => filterItems(item, "deactivated"))
        .length.toString(),
    },
    {
      active: "Scheduled",
      badge: listB2BSetting
        ?.filter((item: any) => filterItems(item, "scheduled"))
        .length.toString(),
    },
  ];

  const tabs: TabProps[] = itemStrings.map((item, index) => ({
    index,
    id: `${item}-${index}`,
    content: item.active,
    badge: item.badge,
    onAction: () => {},
    isLocked: index === 0,
  }));

  const { mode, setMode } = useSetIndexFiltersMode();

  const [queryValue, setQueryValue] = useState("");

  const handleFiltersQueryChange = useCallback(
    (value: string) => setQueryValue(value),
    [],
  );

  const handleFiltersClearAll = useCallback(() => {}, []);

  const [sortColumn, setSortColumn] = useState<{
    headingIndex: number;
    direction: "ascending" | "descending";
  }>();
  const [selectedTab, setSelectedTab] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const filteredListB2BSetting =
    listB2BSetting?.filter((item: any) => {
      switch (selectedTab) {
        case 1: // TAB Activated
          return filterItems(item, "activated");
        case 2: // TAB Deactivated
          return filterItems(item, "deactivated");
        case 3: // TAB Scheduled
          return filterItems(item, "scheduled");
        default:
          return true;
      }
    }) ?? [];

  sortColumn &&
    filteredListB2BSetting.sort((a: any, b: any) => {
      if (a.name < b.name) {
        return sortColumn.direction === "ascending" ? -1 : 1;
      }
      if (a.name > b.name) {
        return sortColumn.direction === "ascending" ? 1 : -1;
      }
      return 0;
    });

  const currentItems = filteredListB2BSetting.slice(
    indexOfFirstItem,
    indexOfLastItem,
  );

  const resourceName = {
    singular: "name",
    plural: "pricing",
  };

  const {
    selectedResources,
    allResourcesSelected,
    handleSelectionChange,
    clearSelection,
  } = useIndexResourceState(listB2BSetting as any);

  const promotedBulkActions = [
    {
      content: "Activate",
      onAction: () => {
        clearSelection();

        fetcher.submit(
          {
            action: "bulkActivate",
            data: { ids: selectedResources },
          },
          {
            method: "post",
            encType: "application/json",
          },
        );
      },
    },
    {
      content: "Deactivate",
      onAction: () => {
        clearSelection();

        fetcher.submit(
          {
            action: "bulkDeactivate",
            data: { ids: selectedResources },
          },
          {
            method: "post",
            encType: "application/json",
          },
        );
      },
    },
    {
      content: "Delete",
      destructive: true,
      onAction: () => {
        setIdsToDelete(selectedResources);
        shopify.modal.show(MODAL_ID);
      },
    },
  ];

  const renderStatus = (startDate: string, endDate: string) => {
    const currentDate = new Date();
    const startDateDate = new Date(startDate);
    const endDateDate =
      endDate && endDate.trim() !== "" ? new Date(endDate) : null;

    // Nếu startDate trong tương lai -> Scheduled
    if (startDate && startDateDate > currentDate) {
      return <Badge tone="attention">Scheduled</Badge>;
    }

    // Nếu có endDate và endDate <= currentDate -> Deactivated
    if (endDateDate && endDateDate <= currentDate) {
      return <Badge tone="new">Deactivated</Badge>;
    }

    // Nếu startDate <= currentDate và (không có endDate hoặc endDate > currentDate) -> Activated
    if (
      startDateDate <= currentDate &&
      (!endDateDate || endDateDate > currentDate)
    ) {
      return <Badge tone="success">Activated</Badge>;
    }

    return <Badge tone="success">Activated</Badge>;
  };

  const renderEndDateColumn = (
    startDate: string,
    endDate: string | null,
    updatedAt: string,
  ) => {
    if (!endDate) {
      return "";
    }

    return formatDate(endDate, loaderData.graphqlData?.shop.ianaTimezone);
  };

  const renderStartDateColumn = (startDate: string, createdAt: string) => {
    return startDate
      ? formatDate(startDate, loaderData.graphqlData?.shop?.ianaTimezone)
      : formatDate(createdAt, loaderData.graphqlData?.shop?.ianaTimezone);
  };

  function renderBadge(type: string) {
    switch (type) {
      case "QUANTITY_BREAK":
        return <Badge tone="new">Quantity Break</Badge>;
      case "B2B_PRICE":
        return <Badge tone="new">B2B Price</Badge>;
      default:
        return <Badge tone="success">B2B</Badge>;
    }
  }

  useEffect(() => {
    if (fetcher.data) {
      if (fetcher.data?.success) {
        shopify.toast.show(fetcher.data.message, {
          duration: 3000,
        });
        setVariantLimitError(null);
      } else {
        const message = fetcher.data?.message || "Something went wrong";
        if (
          message.includes("system limit") ||
          message.includes("Cannot activate") ||
          message.includes("exceeding")
        ) {
          setVariantLimitError(message);
        } else {
          shopify.toast.show(message, {
            duration: 5000,
            isError: true,
          });
        }
      }
    }
  }, [fetcher.data]);

  const busyAction = useField(false);

  useEffect(() => {
    busyAction.onChange(fetcher.state !== "idle");
  }, [fetcher.state]); //eslint-disable-line

  return (
    <BlockStack gap="400">
      {variantLimitError && (
        <Banner
          tone="critical"
          icon={AlertTriangleIcon}
          onDismiss={() => setVariantLimitError(null)}
        >
          <Text as="p" variant="bodyMd">
            {variantLimitError}
          </Text>
        </Banner>
      )}

      <Card padding="0" key={listB2BSetting.length}>
        <IndexFilters
          loading={fetcher.state !== "idle"}
          queryValue={queryValue}
          queryPlaceholder="Searching in all"
          onQueryChange={handleFiltersQueryChange}
          onQueryClear={() => setQueryValue("")}
          tabs={tabs}
          selected={selectedTab}
          onSelect={(selectedTabIndex) => {
            setSelectedTab(selectedTabIndex);
            switch (selectedTabIndex) {
              case 1: // ACTIVE
                setCurrentPage(1);
                break;
              case 2: // INACTIVE
                setCurrentPage(1);
                break;
              default:
                setCurrentPage(1);
                break;
            }
          }}
          onClearAll={handleFiltersClearAll}
          mode={mode}
          setMode={setMode}
          canCreateNewView={false}
          filters={[]}
          hideFilters
          hideQueryField
        />
        <div className="relative">
          <IndexTable
            resourceName={resourceName}
            itemCount={currentItems.length}
            selectedItemsCount={
              allResourcesSelected ? "All" : selectedResources.length
            }
            promotedBulkActions={promotedBulkActions}
            onSelectionChange={handleSelectionChange}
            headings={[
              { title: "Name" },
              { title: "Type" },
              { title: "Start date" },
              { title: "End date" },
              { title: "Status" },
              { title: "Priority" },
              { title: "Action", alignment: "end" },
            ]}
            sortable={[true, false, false, false, false]}
            sortDirection={sortColumn?.direction}
            sortColumnIndex={sortColumn ? sortColumn.headingIndex : undefined}
            onSort={(headingIndex, direction) => {
              setSortColumn({
                headingIndex,
                direction,
              });
            }}
            pagination={{
              hasNext: indexOfLastItem < filteredListB2BSetting.length,
              hasPrevious: indexOfFirstItem > 0,
              onNext: () => {
                setCurrentPage((currentPage) => currentPage + 1);
              },
              onPrevious: () => {
                setCurrentPage((currentPage) => currentPage - 1);
              },
            }}
          >
            {(currentItems as any[]).map(
              (
                {
                  id,
                  name,
                  startDate,
                  endDate,
                  priority,
                  createdAt,
                  updatedAt,
                  settingB2BPricingType,
                },
                index,
              ) => (
                <IndexTable.Row
                  id={id as any}
                  key={id}
                  selected={selectedResources.includes(id as any)}
                  position={index}
                >
                  <IndexTable.Cell
                  // className="w-[35%]"
                  >
                    <Text as="span" variant="bodyMd" fontWeight="semibold">
                      {name}
                    </Text>
                  </IndexTable.Cell>
                  <IndexTable.Cell>
                    {renderBadge(settingB2BPricingType)}
                  </IndexTable.Cell>
                  <IndexTable.Cell>
                    {renderStartDateColumn(startDate, createdAt)}
                  </IndexTable.Cell>
                  <IndexTable.Cell>
                    {renderEndDateColumn(startDate, endDate, updatedAt)}
                  </IndexTable.Cell>
                  <IndexTable.Cell>
                    {renderStatus(startDate, endDate || "")}
                  </IndexTable.Cell>

                  <IndexTable.Cell>
                    <Text as="span" numeric>
                      {priority}
                    </Text>
                  </IndexTable.Cell>
                  <IndexTable.Cell className="w-[10%]">
                    <div onClick={(e) => e.stopPropagation()}>
                      <TableActions
                        id={id}
                        navigate={navigate}
                        busyAction={busyAction}
                        onDelete={(id) => setIdsToDelete([id])}
                        settingB2BPricingType={settingB2BPricingType}
                      />
                    </div>
                  </IndexTable.Cell>
                </IndexTable.Row>
              ),
            )}
          </IndexTable>
          {busyAction.value && (
            <div className="absolute top-0 left-0 w-full h-full z-50 cursor-not-allowed"></div>
          )}
        </div>
        <Modal id={MODAL_ID}>
          <p
            style={{
              padding: "10px",
            }}
          >
            Delete pricing(s) can't be undone. Are you sure you want to delete
            the selected pricing(s)?
          </p>
          <TitleBar title="Delete selected pricing(s)?">
            <button
              variant="primary"
              tone="critical"
              onClick={() => {
                fetcher.submit(
                  {
                    action: idsToDelete.length > 0 ? "bulkDelete" : "delete",
                    data:
                      idsToDelete.length > 0
                        ? { ids: idsToDelete }
                        : { id: idsToDelete },
                  },
                  {
                    method: "POST",
                    encType: "application/json",
                  },
                );
                shopify.modal.hide(MODAL_ID);
                clearSelection();
              }}
            >
              Delete
            </button>
            <button onClick={() => shopify.modal.hide(MODAL_ID)}>Cancel</button>
          </TitleBar>
        </Modal>
      </Card>
    </BlockStack>
  );
}

const MODAL_ID = "modal-confirm-delete";

const TableActions = ({
  id,
  navigate,
  busyAction,
  onDelete,
  settingB2BPricingType,
}: {
  id: number;
  navigate: any;
  busyAction: Field<boolean>;
  settingB2BPricingType: "QUANTITY_BREAK" | "B2B_PRICE";
  onDelete: (id: number) => void;
}) => {
  const shopify = useAppBridge();

  const fetcher = useFetcher();
  const navigation = useNavigation();
  const busyDuplicate =
    navigation.location?.pathname ===
    `/app/price/setting/b2b-pricing/${id}/duplicate`;

  const busyDelete =
    fetcher.state !== "idle" && (fetcher.json as any)?.action === "delete";

  useEffect(() => {
    busyAction.onChange(fetcher.state !== "idle");
    return () => {
      busyAction.onChange(false);
    };
  }, [fetcher.state]); //eslint-disable-line

  return (
    <InlineStack gap="100" blockAlign="center" align="end" wrap={false}>
      <Button
        loading={
          navigation.location?.pathname ===
          `/app/price/setting/b2b-pricing/${id}`
        }
        icon={EditIcon}
        variant="plain"
        onClick={() => {
          if (settingB2BPricingType === "QUANTITY_BREAK") {
            navigate(`/app/price/setting/quantity-break/${id}`);
          } else {
            navigate(`/app/price/setting/b2b-pricing/${id}`);
          }
        }}
      />
      <Button
        loading={busyDuplicate}
        icon={DuplicateIcon}
        variant="plain"
        onClick={() => {
          if (settingB2BPricingType === "QUANTITY_BREAK") {
            navigate(`/app/price/setting/quantity-break/${id}?duplicate=true`);
          } else {
            navigate(`/app/price/setting/b2b-pricing/${id}/duplicate`);
          }
        }}
      />
      <Button
        loading={busyDelete}
        icon={DeleteIcon}
        variant="plain"
        tone="critical"
        onClick={() => {
          shopify.modal.show(MODAL_ID);
          onDelete(id);
        }}
      />
    </InlineStack>
  );
};

function formatDate(isoString: string, ianaTimezone: string) {
  const date = getDateTimeInShopTimeZone(isoString, ianaTimezone);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
}

const filterItems = (
  item: any,
  status: "activated" | "deactivated" | "scheduled",
): boolean => {
  const currentDate = new Date();
  const startDateDate = item.startDate ? new Date(item.startDate) : null;
  const endDateDate = item.endDate ? new Date(item.endDate) : null;

  switch (status) {
    case "activated": {
      // Activated: startDate <= currentDate và (không có endDate hoặc endDate > currentDate)
      return !!(
        startDateDate &&
        startDateDate <= currentDate &&
        (!endDateDate || endDateDate > currentDate)
      );
    }
    case "deactivated": {
      // Deactivated: có endDate và endDate <= currentDate
      return !!(endDateDate && endDateDate <= currentDate);
    }
    case "scheduled": {
      // Scheduled: startDate > currentDate
      return !!(startDateDate && startDateDate > currentDate);
    }

    default:
      return true;
  }
};
