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
  Button,
  Card,
  EmptyState,
  IndexFilters,
  IndexTable,
  InlineStack,
  Text,
  // useBreakpoints,
  useIndexResourceState,
  useSetIndexFiltersMode,
} from "@shopify/polaris";
import { DeleteIcon, DuplicateIcon, EditIcon } from "@shopify/polaris-icons";
import { type Field, useField } from "@shopify/react-form";
import { useCallback, useEffect, useState } from "react";
import { type OrderLimitFormData } from "~/modules/order-limit/schemas/order-limit.schema";
import "~/styles/IndexTableListFilter.css";

export default function OrderLimitListTable() {
  const navigate = useNavigate();
  const loaderData = useLoaderData<any>();

  const { orderLimits } = loaderData;

  const [idsToDelete, setIdsToDelete] = useState<(number | string)[]>([]);

  const fetcher = useFetcher<any>();
  const itemStrings = [
    {
      active: "All",
      badge: orderLimits?.length.toString(),
    },
    {
      active: "Activated",
      badge: orderLimits
        ?.filter((item: any) => filterItems(item, true))
        .length.toString(),
    },
    {
      active: "Deactivated",
      badge: orderLimits
        ?.filter((item: any) => filterItems(item, false))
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
    orderLimits?.filter((item: any) => {
      switch (selectedTab) {
        case 1: // TAB Activated
          return filterItems(item, true);
        case 2: // TAB Deactivated
          return filterItems(item, false);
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
    plural: "order limit",
  };

  const {
    selectedResources,
    allResourcesSelected,
    handleSelectionChange,
    clearSelection,
  } = useIndexResourceState(orderLimits as any);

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

  const renderStatus = (isActive: boolean) => {
    return (
      <Badge tone={isActive ? "success" : "new"}>
        {isActive ? "Activated" : "Deactivated"}
      </Badge>
    );
  };

  useEffect(() => {
    if (fetcher.data) {
      if (fetcher.data?.success) {
        shopify.toast.show(fetcher.data.message, {
          duration: 3000,
        });
      } else {
        shopify.toast.show(fetcher.data?.message || "Something went wrong", {
          duration: 2000,
          isError: true,
        });
      }
    }
  }, [fetcher.data]);

  const busyAction = useField(false);

  useEffect(() => {
    busyAction.onChange(fetcher.state !== "idle");
  }, [fetcher.state]); //eslint-disable-line

  return (
    <Card padding="0">
      {orderLimits.length === 0 ? (
        <EmptyState
          heading="No order limits in the list"
          image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
        />
      ) : (
        <>
          {" "}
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
              // condensed={useBreakpoints().xsDown}
              resourceName={resourceName}
              itemCount={currentItems.length}
              selectedItemsCount={
                allResourcesSelected ? "All" : selectedResources.length
              }
              promotedBulkActions={promotedBulkActions}
              onSelectionChange={handleSelectionChange}
              headings={[
                { title: "Name" },
                { title: "Status" },
                { title: "Priority" },
                { title: "Action", alignment: "end" },
              ]}
              sortable={[true, false, false, false]}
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
                ({ id, name, priority, isActive }, index) => (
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
                    <IndexTable.Cell>{renderStatus(isActive)}</IndexTable.Cell>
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
        </>
      )}

      <Modal id={MODAL_ID}>
        <p
          style={{
            padding: "10px",
          }}
        >
          Delete order limit rule can't be undone. Are you sure you want to delete the
          selected order limit rule?
        </p>
        <TitleBar title="Delete selected order limit rule?">
          <button
            variant="primary"
            tone="critical"
            onClick={() => {
              fetcher.submit(
                {
                  action: "delete",
                  data: { ids: idsToDelete },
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
  );
}

const MODAL_ID = "modal-confirm-delete";

const TableActions = ({
  id,
  navigate,
  busyAction,
  onDelete,
}: {
  id: number;
  navigate: any;
  busyAction: Field<boolean>;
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
          navigate(`/app/order/order-limit/${id}`);
        }}
      />
      <Button
        loading={busyDuplicate}
        icon={DuplicateIcon}
        variant="plain"
        onClick={() => {
          navigate(`/app/order/order-limit/${id}?duplicate=true`);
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

const filterItems = (item: OrderLimitFormData, status: boolean): boolean => {
  return item.isActive === status;
};
