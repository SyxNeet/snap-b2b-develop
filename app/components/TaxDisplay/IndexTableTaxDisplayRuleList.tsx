import { useFetcher, useNavigate, useNavigation } from "@remix-run/react";
import { Modal, TitleBar, useAppBridge } from "@shopify/app-bridge-react";
import type { TabProps } from "@shopify/polaris";
import {
  Badge,
  Button,
  Card,
  IndexFilters,
  IndexTable,
  InlineStack,
  Text,
  useIndexResourceState,
  useSetIndexFiltersMode,
} from "@shopify/polaris";
import { DeleteIcon, DuplicateIcon, EditIcon } from "@shopify/polaris-icons";
import { type Field, useField } from "@shopify/react-form";
import { useCallback, useEffect, useMemo, useState } from "react";
import "~/styles/IndexTableListFilter.css";

export function IndexTableTaxDisplayRuleList({
  taxDisplaySetting,
}: {
  taxDisplaySetting: any;
}) {
  const navigate = useNavigate();
  const shopify = useAppBridge();
  const fetcher = useFetcher<any>();

  const [queryValue, setQueryValue] = useState("");
  const [selectedTab, setSelectedTab] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [idsToDelete, setIdsToDelete] = useState<number[]>([]);
  const itemsPerPage = 5;

  const filteredData = useMemo(() => {
    let filtered = taxDisplaySetting;

    if (queryValue !== "") {
      filtered = filtered.filter((item: any) =>
        item.name.toLowerCase().includes(queryValue.toLowerCase()),
      );
    }
    switch (selectedTab) {
      case 1:
        filtered = filtered.filter((item: any) => item.status === true);
        break;
      case 2:
        filtered = filtered.filter((item: any) => item.status === false);
        break;
      default:
        break;
    }

    return filtered;
  }, [taxDisplaySetting, queryValue, selectedTab]);

  const totalItems = filteredData.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredData.slice(indexOfFirstItem, indexOfLastItem);

  const allCount = taxDisplaySetting.length;
  const activeCount = taxDisplaySetting.filter(
    (item: any) => item.status === true,
  ).length;
  const inactiveCount = taxDisplaySetting.filter(
    (item: any) => item.status === false,
  ).length;

  const itemStrings = [
    {
      active: "All",
      badge: String(allCount),
    },
    {
      active: "Active",
      badge: String(activeCount),
    },
    {
      active: "Inactive",
      badge: String(inactiveCount),
    },
  ];

  const tabs: TabProps[] = itemStrings.map((item, index) => ({
    index,
    id: `${item.active}-${index}`,
    content: item.active,
    badge: item.badge,
    onAction: () => {},
    isLocked: index === 0,
  }));

  const { mode, setMode } = useSetIndexFiltersMode();

  const handleFiltersQueryChange = useCallback((value: string) => {
    setQueryValue(value);
    setCurrentPage(1);
  }, []);

  const handleFiltersClearAll = useCallback(() => {
    setQueryValue("");
    setSelectedTab(0);
    setCurrentPage(1);
  }, []);

  const [sortColumn, setSortColumn] = useState<{
    headingIndex: number;
    direction: "ascending" | "descending";
  }>();

  const resourceName = {
    singular: "tax display rule",
    plural: "tax display rules",
  };

  const {
    selectedResources,
    allResourcesSelected,
    handleSelectionChange,
    clearSelection,
  } = useIndexResourceState(currentItems);

  const promotedBulkActions = [
    {
      content: "Activate",
      onAction: () => {
        fetcher.submit(
          {
            action: "bulkActivate",
            data: { ids: selectedResources, type: "activate" },
          },
          {
            method: "post",
            encType: "application/json",
          },
        );
        clearSelection();
      },
    },
    {
      content: "Deactivate",
      onAction: () => {
        fetcher.submit(
          {
            action: "bulkDeactivate",
            data: { ids: selectedResources, type: "deactivate" },
          },
          {
            method: "post",
            encType: "application/json",
          },
        );
        clearSelection();
      },
    },
    {
      content: "Delete",
      destructive: true,
      onAction: () => {
        setIdsToDelete(selectedResources.map((id) => Number(id)));
        shopify.modal.show(MODAL_ID);
      },
    },
  ];

  const renderStatus = (status: boolean) => {
    if (status) {
      return <Badge tone="success">Activated</Badge>;
    } else {
      return <Badge tone="new">Deactivated</Badge>;
    }
  };

  useEffect(() => {
    if (fetcher.data) {
      if (fetcher.data?.success) {
        shopify.toast.show(
          fetcher.data.message || "Action completed successfully",
          {
            duration: 1000,
          },
        );
      } else {
        shopify.toast.show(fetcher.data?.message || "Something went wrong", {
          duration: 1000,
          isError: true,
        });
      }
    }
  }, [fetcher.data]);

  const busyAction = useField(false);

  useEffect(() => {
    busyAction.onChange(fetcher.state !== "idle");
  }, [fetcher.state]); //eslint-disable-line

  const deleteById = (id: number) => {
    setIdsToDelete([id]);
    shopify.modal.show(MODAL_ID);
  };

  const activateById = (id: number) => {
    fetcher.submit(
      {
        action: "activate",
        data: { id, type: "activate" },
      },
      { method: "POST", encType: "application/json" },
    );
  };

  return (
    <Card padding="0">
      <IndexFilters
        loading={fetcher.state !== "idle"}
        queryValue={queryValue}
        queryPlaceholder="Search tax display rules"
        onQueryChange={handleFiltersQueryChange}
        onQueryClear={() => {
          setQueryValue("");
          setCurrentPage(1);
        }}
        tabs={tabs}
        selected={selectedTab}
        onSelect={(selectedTabIndex) => {
          setSelectedTab(selectedTabIndex);
          setCurrentPage(1);
        }}
        onClearAll={handleFiltersClearAll}
        mode={mode}
        setMode={setMode}
        canCreateNewView={false}
        filters={[]}
        hideFilters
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
            { title: "Status" },
            { title: "Customer group" },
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
            hasNext: currentPage < totalPages,
            hasPrevious: currentPage > 1,
            onNext: () => setCurrentPage(currentPage + 1),
            onPrevious: () => setCurrentPage(currentPage - 1),
          }}
        >
          {currentItems.map(
            ({ id, name, status, applyCustomers, priority }, index) => (
              <IndexTable.Row
                id={id}
                key={id}
                selected={selectedResources.includes(id)}
                position={index}
              >
                <IndexTable.Cell>
                  <Text as="span" variant="bodyMd" fontWeight="semibold">
                    {name}
                  </Text>
                </IndexTable.Cell>

                <IndexTable.Cell>{renderStatus(status)}</IndexTable.Cell>

                <IndexTable.Cell className="w-[20%]">
                  {applyCustomers?.type?.[0] || "All customers"}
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
                      status={status}
                      navigate={navigate}
                      busyAction={busyAction}
                      onDelete={(id) => deleteById(id)}
                      onActivate={(id) => activateById(id)}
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
          Deleting tax display rule(s) can't be undone. Are you sure you want to
          delete the selected tax display rule(s)?
        </p>
        <TitleBar title="Delete selected tax display rule(s)?">
          <button
            variant="primary"
            tone="critical"
            onClick={() => {
              fetcher.submit(
                {
                  action: idsToDelete.length > 1 ? "bulkDelete" : "delete",
                  data:
                    idsToDelete.length > 1
                      ? { ids: idsToDelete }
                      : { id: idsToDelete[0] },
                },
                {
                  method: "POST",
                  encType: "application/json",
                },
              );
              shopify.modal.hide(MODAL_ID);
              setIdsToDelete([]);
              clearSelection();
            }}
          >
            Delete
          </button>
          <button
            onClick={() => {
              shopify.modal.hide(MODAL_ID);
              setIdsToDelete([]);
            }}
          >
            Cancel
          </button>
        </TitleBar>
      </Modal>
    </Card>
  );
}

const MODAL_ID = "modal-confirm-delete";

const TableActions = ({
  id,
  status,
  navigate,
  busyAction,
  onDelete,
  onActivate,
}: {
  id: number;
  status: boolean;
  navigate: any;
  busyAction: Field<boolean>;
  onDelete: (id: number) => void;
  onActivate: (id: number) => void;
}) => {
  const fetcher = useFetcher();
  const navigation = useNavigation();

  const busyDelete =
    fetcher.state !== "idle" && (fetcher.json as any)?.action === "delete";

  useEffect(() => {
    busyAction.onChange(fetcher.state !== "idle");
    return () => {
      busyAction.onChange(false);
    };
  }, [fetcher.state]); //eslint-disable-line

  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingDuplicate, setIsLoadingDuplicate] = useState(false);
  return (
    <InlineStack gap="100" blockAlign="center" align="end" wrap={false}>
      <Button
        loading={isLoading}
        icon={EditIcon}
        variant="plain"
        onClick={() => {
          setIsLoading(true);
          navigate(`/app/tax-display/settings/${id}`);
        }}
      />
      <Button
        loading={isLoadingDuplicate}
        icon={DuplicateIcon}
        variant="plain"
        onClick={() => {
          setIsLoadingDuplicate(true);
          navigate(`/app/tax-display/settings/${id}?duplicate=true`);
        }}
      />
      <Button
        loading={busyDelete}
        icon={DeleteIcon}
        variant="plain"
        tone="critical"
        onClick={() => {
          onDelete(id);
        }}
      />
    </InlineStack>
  );
};
