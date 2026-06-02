import { useFetcher, useNavigate } from "@remix-run/react";
import { Modal, TitleBar, useAppBridge } from "@shopify/app-bridge-react";
import type { TabProps } from "@shopify/polaris";
import {
  Badge,
  Button,
  Card,
  IndexFilters,
  IndexTable,
  InlineStack,
  Link,
  Text,
  useIndexResourceState,
  useSetIndexFiltersMode,
} from "@shopify/polaris";
import { DeleteIcon, DuplicateIcon, EditIcon } from "@shopify/polaris-icons";
import type { Field } from "@shopify/react-form";
import { useCallback, useEffect, useMemo, useState } from "react";
import "~/styles/IndexTableListFilter.css";

const APPLY_CUSTOMERS_LABELS: Record<string, string> = {
  all_customers: "All customers",
  logged_in_customers: "Logged in customers",
  customer_tags: "Customer tags",
  specific_customers: "Specific customers",
  specific_customer_segments: "Specific customer segments",
};

function formatCreatedDate(date: Date | string) {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  });
}

function getApplyCustomersLabel(applyCustomers: any): string {
  if (!applyCustomers?.type?.[0]) return "All customers";
  const key = applyCustomers.type[0];
  if (key === "customer_tags" && applyCustomers?.tagValue?.length) {
    return applyCustomers.tagValue.join(", ");
  }
  if (key === "specific_customers" && applyCustomers?.customerValue?.length) {
    return applyCustomers.customerValue.map((c: any) => c?.title ?? c?.name).join(", ") || "Specific customers";
  }
  return APPLY_CUSTOMERS_LABELS[key] ?? key;
}

export function IndexTableTaxExemptList({
  taxExemptSettings,
}: {
  taxExemptSettings: any[];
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
    let filtered = taxExemptSettings ?? [];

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
  }, [taxExemptSettings, queryValue, selectedTab]);

  const totalItems = filteredData.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredData.slice(indexOfFirstItem, indexOfLastItem);

  const allCount = taxExemptSettings?.length ?? 0;
  const activeCount =
    taxExemptSettings?.filter((item: any) => item.status === true).length ?? 0;
  const deactivatedCount =
    taxExemptSettings?.filter((item: any) => item.status === false).length ?? 0;

  const itemStrings = [
    { active: "All", badge: String(allCount) },
    { active: "Active", badge: String(activeCount) },
    { active: "Deactivated", badge: String(deactivatedCount) },
  ];

  const tabs: TabProps[] = itemStrings.map((item, index) => ({
    index,
    id: `tax-exempt-${item.active}-${index}`,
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

  const resourceName = {
    singular: "tax exempt rule",
    plural: "tax exempt rules",
  };

  const {
    selectedResources,
    allResourcesSelected,
    handleSelectionChange,
    clearSelection,
  } = useIndexResourceState(currentItems, {
    resourceIDResolver: (item: any) => String(item.id),
  });

  const promotedBulkActions = [
    {
      content: "Activate",
      onAction: () => {
        fetcher.submit(
          {
            action: "bulkActivate",
            data: { ids: selectedResources.map(Number) },
          },
          { method: "post", encType: "application/json" },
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
            data: { ids: selectedResources.map(Number) },
          },
          { method: "post", encType: "application/json" },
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
    }
    return <Badge tone="warning">Deactivated</Badge>;
  };

  useEffect(() => {
    if (fetcher.data) {
      if (fetcher.data?.success) {
        shopify.toast.show(
          fetcher.data.message || "Action completed successfully",
          { duration: 1000 },
        );
      } else {
        shopify.toast.show(
          fetcher.data?.message || "Something went wrong",
          { duration: 1000, isError: true },
        );
      }
    }
  }, [fetcher.data]);

  const busyAction = { value: fetcher.state !== "idle", onChange: () => {} } as Field<boolean>;

  const deleteById = (id: number) => {
    setIdsToDelete([id]);
    shopify.modal.show(MODAL_ID);
  };

  const confirmDelete = () => {
    fetcher.submit(
      {
        action: idsToDelete.length > 1 ? "bulkDelete" : "delete",
        data:
          idsToDelete.length > 1
            ? { ids: idsToDelete }
            : { id: idsToDelete[0] },
      },
      { method: "POST", encType: "application/json" },
    );
    shopify.modal.hide(MODAL_ID);
    setIdsToDelete([]);
    clearSelection();
  };

  return (
    <Card padding="0">
      <IndexFilters
        loading={fetcher.state !== "idle"}
        queryValue={queryValue}
        queryPlaceholder="Search tax exempt rules"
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
            { title: "Apply Customers" },
            { title: "Created Date" },
            { title: "Status" },
            { title: "Priority" },
            { title: "Action", alignment: "end" },
          ]}
          pagination={{
            hasNext: currentPage < totalPages,
            hasPrevious: currentPage > 1,
            onNext: () => setCurrentPage(currentPage + 1),
            onPrevious: () => setCurrentPage(currentPage - 1),
          }}
        >
          {currentItems.map(
            (
              {
                id,
                name,
                status,
                applyCustomers,
                priority,
                createdAt,
              }: any,
              index: number,
            ) => (
              <IndexTable.Row
                id={String(id)}
                key={id}
                selected={selectedResources.includes(String(id))}
                position={index}
              >
                <IndexTable.Cell>
                  <Link
                    url={`/app/tax-exempt/${id}`}
                    removeUnderline
                    monochrome
                  >
                    <Text as="span" variant="bodyMd" fontWeight="semibold">
                      {name}
                    </Text>
                  </Link>
                </IndexTable.Cell>

                <IndexTable.Cell className="w-[18%]">
                  <Text as="span" variant="bodyMd">
                    {getApplyCustomersLabel(applyCustomers)}
                  </Text>
                </IndexTable.Cell>

                <IndexTable.Cell>
                  <Text as="span" variant="bodyMd">
                    {formatCreatedDate(createdAt)}
                  </Text>
                </IndexTable.Cell>

                <IndexTable.Cell>{renderStatus(status)}</IndexTable.Cell>

                <IndexTable.Cell>
                  <Text as="span" numeric>
                    {priority}
                  </Text>
                </IndexTable.Cell>

                <IndexTable.Cell>
                  <div onClick={(e) => e.stopPropagation()}>
                    <TableActions
                      id={id}
                      navigate={navigate}
                      onDelete={deleteById}
                    />
                  </div>
                </IndexTable.Cell>
              </IndexTable.Row>
            ),
          )}
        </IndexTable>
        {busyAction.value && (
          <div className="absolute top-0 left-0 w-full h-full z-50 cursor-not-allowed" />
        )}
      </div>
      <Modal id={MODAL_ID}>
        <p style={{ padding: "10px" }}>
          Deleting tax exempt rule(s) can&apos;t be undone. Are you sure you
          want to delete the selected rule(s)?
        </p>
        <TitleBar title="Delete selected tax exempt rule(s)?">
          <button
            variant="primary"
            tone="critical"
            onClick={confirmDelete}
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

const MODAL_ID = "modal-tax-exempt-confirm-delete";

function TableActions({
  id,
  navigate,
  onDelete,
}: {
  id: number;
  navigate: (path: string) => void;
  onDelete: (id: number) => void;
}) {
  const [isLoadingEdit, setIsLoadingEdit] = useState(false);
  const [isLoadingDuplicate, setIsLoadingDuplicate] = useState(false);

  return (
    <InlineStack gap="100" blockAlign="center" align="end" wrap={false}>
      <Button
        loading={isLoadingEdit}
        icon={EditIcon}
        variant="plain"
        accessibilityLabel="Edit"
        onClick={() => {
          setIsLoadingEdit(true);
          navigate(`/app/tax-exempt/${id}`);
        }}
      />
      <Button
        loading={isLoadingDuplicate}
        icon={DuplicateIcon}
        variant="plain"
        accessibilityLabel="Duplicate"
        onClick={() => {
          setIsLoadingDuplicate(true);
          navigate(`/app/tax-exempt/${id}?duplicate=true`);
        }}
      />
      <Button
        icon={DeleteIcon}
        variant="plain"
        tone="critical"
        accessibilityLabel="Delete"
        onClick={() => onDelete(id)}
      />
    </InlineStack>
  );
}
