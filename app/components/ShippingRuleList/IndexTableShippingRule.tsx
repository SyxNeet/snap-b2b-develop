import {
  useActionData,
  useFetcher,
  useLoaderData,
  useNavigate,
  useNavigation,
  useSubmit,
} from "@remix-run/react";
import { Modal, TitleBar, useAppBridge } from "@shopify/app-bridge-react";
import type { TabProps } from "@shopify/polaris";
import {
  ActionList,
  Badge,
  Box,
  Button,
  Card,
  IndexFilters,
  IndexTable,
  InlineStack,
  Popover,
  Text,
  useIndexResourceState,
  useSetIndexFiltersMode,
} from "@shopify/polaris";
import { DeleteIcon, DuplicateIcon, EditIcon } from "@shopify/polaris-icons";
import { type Field, useField } from "@shopify/react-form";
import { useCallback, useEffect, useState } from "react";
import { type ShippingRuleListLoaderData } from "~/routes/app.shipping-rules";
import "~/styles/IndexTableListFilter.css";

export default function IndexTableShippingRule() {
  const navigate = useNavigate();
  const navigation = useNavigation();
  const loaderData = useLoaderData<ShippingRuleListLoaderData>();
  const actionData = useActionData<any>();
  const submit = useSubmit();

  const [idsToDelete, setIdsToDelete] = useState<(number | string)[]>([]);

  useEffect(() => {
    if (actionData && actionData.success) {
      shopify.toast.show(actionData.message, {
        duration: 3000,
      });
    }
  }, [actionData]);

  // Function để xác định status của shipping rule
  const getStatus = (startDate: string, endDate: string | null) => {
    const currentDate = new Date();
    const startDateDate = new Date(startDate);
    const endDateDate =
      endDate && endDate.trim() !== "" ? new Date(endDate) : null;

    // If startDate is in the future -> Scheduled
    if (startDate && startDateDate > currentDate) {
      return "Scheduled";
    }

    // If there is endDate and endDate <= currentDate -> Deactivated
    if (endDateDate && endDateDate <= currentDate) {
      return "Deactivated";
    }

    // If startDate <= currentDate and (no endDate or endDate > currentDate) -> Activated
    if (
      startDateDate <= currentDate &&
      (!endDateDate || endDateDate > currentDate)
    ) {
      return "Activated";
    }

    return "Activated";
  };

  // Đếm số lượng theo status
  const statusCounts = loaderData.shippingRules.reduce(
    (acc, rule) => {
      const status = getStatus(rule.startDate, rule.endDate);
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    },
    { Activated: 0, Deactivated: 0, Scheduled: 0 } as Record<string, number>,
  );

  const totalCount = loaderData.shippingRules.length;

  const itemStrings = [
    {
      active: "All",
      badge: totalCount.toString(),
    },
    {
      active: "Activated",
      badge: statusCounts.Activated.toString(),
    },
    {
      active: "Deactivated",
      badge: statusCounts.Deactivated.toString(),
    },
    {
      active: "Scheduled",
      badge: statusCounts.Scheduled.toString(),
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
  const [popoverActive, setPopoverActive] = useState<string | undefined>();
  const [selectedTab, setSelectedTab] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;

  // Lọc dữ liệu theo status đã chọn
  const filteredByStatus = loaderData.shippingRules.filter((rule) => {
    if (selectedTab === 0) return true; // All
    const status = getStatus(rule.startDate, rule.endDate);
    switch (selectedTab) {
      case 1: // Activated
        return status === "Activated";
      case 2: // Deactivated
        return status === "Deactivated";
      case 3: // Scheduled
        return status === "Scheduled";
      default:
        return true;
    }
  });

  // Lọc dữ liệu theo trang hiện tại
  const currentShippingRules = filteredByStatus.slice(
    indexOfFirstItem,
    indexOfLastItem,
  );
  const totalItems = filteredByStatus.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);

  // Đảm bảo currentPage không vượt quá totalPages
  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const resourceName = {
    singular: "shipping rule",
    plural: "shipping rules",
  };

  const { selectedResources, allResourcesSelected, handleSelectionChange } =
    useIndexResourceState(currentShippingRules);

  const handleDelete = () => {
    const formData = new FormData();
    formData.append("action", "bulkDelete");
    formData.append("data", JSON.stringify(idsToDelete.map((id) => +id)));

    submit(formData, {
      method: "POST",
    });

    shopify.modal.hide(MODAL_ID);
  };

  const handleActivate = () => {
    const formData = new FormData();
    formData.append("action", "bulkActivate");
    formData.append("data", JSON.stringify(selectedResources.map((id) => +id)));

    submit(formData, {
      method: "POST",
    });
  };

  const handleDeactivate = () => {
    const formData = new FormData();
    formData.append("action", "bulkDeactivate");
    formData.append("data", JSON.stringify(selectedResources.map((id) => +id)));

    submit(formData, {
      method: "POST",
    });
  };

  const promotedBulkActions = [
    {
      content: "Activate",
      onAction: handleActivate,
    },
    {
      content: "Deactivate",
      onAction: handleDeactivate,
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

  const renderStatus = (startDate: string, endDate: string | null) => {
    const status = getStatus(startDate, endDate);

    switch (status) {
      case "Scheduled":
        return <Badge tone="attention">Scheduled</Badge>;
      case "Deactivated":
        return <Badge tone="new">Deactivated</Badge>;
      case "Activated":
        return <Badge tone="success">Activated</Badge>;
      default:
        return <Badge tone="success">Activated</Badge>;
    }
  };

  const renderEndDateColumn = (
    startDate: string,
    endDate: string | null,
    updatedAt: string,
  ) => {
    if (!endDate) {
      return "";
    }

    return formatDate(endDate);
  };

  const renderStartDateColumn = (startDate: string, createdAt: string) => {
    return startDate ? formatDate(startDate) : formatDate(createdAt);
  };

  const busyAction = useField(false);

  return (
    <Card padding="0" roundedAbove="xs">
      <IndexFilters
        loading={navigation.state !== "idle"}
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
          itemCount={totalItems}
          selectedItemsCount={
            allResourcesSelected ? "All" : selectedResources.length
          }
          promotedBulkActions={promotedBulkActions}
          onSelectionChange={handleSelectionChange}
          headings={[
            { title: "Name" },
            { title: "Start date" },
            { title: "End date" },
            { title: "" },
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
            hasNext: indexOfLastItem < totalItems,
            hasPrevious: indexOfFirstItem > 0,
            onNext: () => {
              setCurrentPage((currentPage) => currentPage + 1);
            },
            onPrevious: () => {
              setCurrentPage((currentPage) => currentPage - 1);
            },
          }}
        >
          {currentShippingRules.map(
            (
              {
                id,
                name,
                startDate,
                endDate,
                applyToCustomerType,
                applyToCustomerValue,
                priority,
                createdAt,
                updatedAt,
              },
              index,
            ) => (
              <IndexTable.Row
                id={id.toString()}
                key={id}
                selected={selectedResources
                  .map((item) => item.toString())
                  .includes(id.toString())}
                position={index}
              >
                <IndexTable.Cell>
                  <Box paddingBlock="200">
                    <Text as="span" variant="bodyMd" fontWeight="semibold">
                      {name}
                    </Text>
                  </Box>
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
                <IndexTable.Cell className="w-[20%]">
                  {applyToCustomerType === "CUSTOMER_HAS_TAGS" ? (
                    <Popover
                      active={id.toString() === popoverActive}
                      activator={
                        <div
                          onClick={(e) => e.stopPropagation()}
                          style={{
                            width: "fit-content",
                          }}
                        >
                          <Button
                            onClick={() => {
                              setPopoverActive((prev) => {
                                return prev === id.toString()
                                  ? undefined
                                  : id.toString();
                              });
                            }}
                            variant="monochromePlain"
                            disclosure
                          >
                            {`${(applyToCustomerValue as any[]).length || 0}`}{" "}
                            customer tags
                          </Button>
                        </div>
                      }
                      autofocusTarget="first-node"
                      preferredAlignment="left"
                      onClose={() => {
                        setPopoverActive(undefined);
                      }}
                    >
                      <div onClick={(e) => e.stopPropagation()}>
                        <ActionList
                          actionRole="menuitem"
                          items={(applyToCustomerValue as any[]).map(
                            (item) => ({
                              content: item,
                            }),
                          )}
                        />
                      </div>
                    </Popover>
                  ) : (
                    applyToCustomerType
                  )}
                </IndexTable.Cell>
                <IndexTable.Cell>
                  <Text as="span" numeric>
                    {priority}
                  </Text>
                </IndexTable.Cell>
                <IndexTable.Cell className="w-[10%]">
                  <div onClick={(e) => e.stopPropagation()}>
                    <TableActions
                      id={id.toString()}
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

      <Modal id={MODAL_ID}>
        <p
          style={{
            padding: "10px",
          }}
        >
          Delete shipping rule(s) can't be undone. Are you sure you want to
          delete the selected shipping rule(s)?
        </p>
        <TitleBar title="Delete selected shipping rule(s)?">
          <button variant="primary" tone="critical" onClick={handleDelete}>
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
  id: string;
  navigate: any;
  busyAction: Field<boolean>;
  onDelete: (id: string) => void;
}) => {
  const shopify = useAppBridge();
  const fetcher = useFetcher();
  const navigation = useNavigation();
  const busyDuplicate =
    navigation.location?.pathname ===
    `/app/price/setting/shipping-rules/${id}/duplicate`;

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
        loading={navigation.location?.pathname === `/app/shipping-rules/${id}`}
        icon={EditIcon}
        variant="plain"
        onClick={() => {
          navigate(`/app/shipping-rules/${id}`);
        }}
      />
      <Button
        loading={busyDuplicate}
        icon={DuplicateIcon}
        variant="plain"
        onClick={() => {
          navigate(`/app/shipping-rules/${id}?duplicate=true`);
        }}
        accessibilityLabel="Duplicate"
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

function formatDate(isoString: string) {
  const date = new Date(isoString);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
}
