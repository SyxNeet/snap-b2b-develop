import type { MetaFunction } from "@remix-run/node";
import {
  useLoaderData,
  useNavigate,
  useNavigation,
  useSubmit,
} from "@remix-run/react";
import type { TabProps } from "@shopify/polaris";
import {
  ActionList,
  Badge,
  BlockStack,
  Box,
  Button,
  Card,
  EmptyState,
  IndexFilters,
  IndexTable,
  InlineStack,
  Layout,
  Modal,
  Page,
  Popover,
  Text,
  useIndexResourceState,
  useSetIndexFiltersMode,
} from "@shopify/polaris";
import { DeleteIcon, DuplicateIcon, EditIcon } from "@shopify/polaris-icons";
import { useCallback, useState } from "react";
import { action } from "~/domains/net-term-list/action.server";
import { loader } from "~/domains/net-term-list/loader.server";

export { action, loader };

export const meta: MetaFunction = () => {
  return [{ title: "Net terms list" }];
};

export default function NetTermList() {
  const navigate = useNavigate();
  const loaderData = useLoaderData<typeof loader>();

  const navigation = useNavigation();
  const submit = useSubmit();
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [idToDelete, setIdToDelete] = useState<string | null>(null);
  const [sortColumn, setSortColumn] = useState<{
    headingIndex: number;
    direction: "ascending" | "descending";
  }>();
  const [selectedTab, setSelectedTab] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const { mode, setMode } = useSetIndexFiltersMode();

  const handleBack = () => {
    navigate("/app/order");
  };

  const handleCreateNew = () => {
    navigate("/app/order/net-terms/new");
  };

  const handleBulkActivate = () => {
    const formData = new FormData();
    formData.append("action", "bulk-activate");
    formData.append("ids", selectedResources.join(","));
    submit(formData, { method: "post" });

    clearSelection();
  };

  const handleBulkDeactivate = () => {
    const formData = new FormData();
    formData.append("action", "bulk-deactivate");
    formData.append("ids", selectedResources.join(","));
    submit(formData, { method: "post" });

    clearSelection();
  };

  const handleBulkDelete = () => {
    setIdToDelete(null);
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = () => {
    if (idToDelete) {
      // clearSelection();
      const formData = new FormData();
      formData.append("action", "delete");
      formData.append("id", idToDelete);

      submit(formData, { method: "post" });
      setShowDeleteModal(false);
    } else {
      // bulk delete
      const formData = new FormData();
      formData.append("action", "bulk-delete");
      formData.append("ids", selectedResources.join(","));
      submit(formData, { method: "post" });
      setShowDeleteModal(false);
    }
    clearSelection();
  };

  const handleCancelDelete = () => {
    setShowDeleteModal(false);
  };

  const getStatusBadge = (status: string) => {
    return status === "ACTIVE" ? (
      <Badge tone="success">Activated</Badge>
    ) : (
      <Badge tone="new">Inactive</Badge>
    );
  };

  const renderActions = (id: string) => {
    return (
      <div onClick={(e) => e.stopPropagation()}>
        <InlineStack gap="100" blockAlign="center" align="end" wrap={false}>
          <Button
            icon={EditIcon}
            variant="plain"
            onClick={() => navigate(`/app/order/net-terms/${id}`)}
          />
          <Button
            loading={false}
            icon={DuplicateIcon}
            variant="plain"
            onClick={() => {
              navigate(`/app/order/net-terms/${id}?duplicate=true`);
            }}
          />
          <Button
            loading={false}
            icon={DeleteIcon}
            variant="plain"
            tone="critical"
            onClick={() => {
              setShowDeleteModal(true);
              setIdToDelete(id);
            }}
          />
        </InlineStack>
      </div>
    );
  };

  const itemStrings = [
    {
      id: 1,
      active: "All",
      badge: loaderData.netTerms.length.toString(),
    },
    {
      id: 2,
      active: "Activated",
      badge: loaderData.netTerms
        .filter((t) => t.status === "ACTIVE")
        .length.toString(),
    },
    {
      id: 3,
      active: "Deactivated",
      badge: loaderData.netTerms
        .filter((t) => t.status === "INACTIVE")
        .length.toString(),
    },
  ];

  const tabs: TabProps[] = itemStrings.map((item, index) => ({
    index,
    id: `${item.active}-${index}`,
    content: item.active,
    badge: item.badge,
    isLocked: index === 0,
    onAction: () => {},
  }));

  // Filter data based on selected tab
  const filteredNetTerms = loaderData.netTerms.filter((term) => {
    switch (selectedTab) {
      case 0:
        return true;
      case 1:
        return term.status === "ACTIVE";
      case 2:
        return term.status === "INACTIVE";
      default:
        return true;
    }
  });

  // Sort data based on sortColumn
  if (sortColumn) {
    filteredNetTerms.sort((a, b) => {
      if (sortColumn.headingIndex === 0) {
        // Name column
        if (a.name < b.name) {
          return sortColumn.direction === "ascending" ? -1 : 1;
        }
        if (a.name > b.name) {
          return sortColumn.direction === "ascending" ? 1 : -1;
        }
      }
      return 0;
    });
  }

  // Initialize selection state with filtered data
  const {
    selectedResources,
    allResourcesSelected,
    handleSelectionChange,
    clearSelection,
  } = useIndexResourceState(filteredNetTerms);

  const currentItems = filteredNetTerms.slice(
    indexOfFirstItem,
    indexOfLastItem,
  );

  const resourceName = {
    singular: "net term",
    plural: "net terms",
  };

  const rowMarkup = currentItems.map(
    (
      { id, name, status, priority, applyCustomerOptions, applyCustomerValue },
      index,
    ) => (
      <IndexTable.Row
        disabled={
          navigation.state !== "idle" &&
          navigation.formData?.get("action") === "delete" &&
          navigation.formData?.get("id") === id.toString()
        }
        id={id}
        key={id}
        selected={selectedResources.includes(id)}
        position={index}
      >
        <IndexTable.Cell>
          <Text as="span" variant="bodyMd" fontWeight="medium">
            {name}
          </Text>
        </IndexTable.Cell>
        <IndexTable.Cell>{getStatusBadge(status)}</IndexTable.Cell>
        <IndexTable.Cell>
          {applyCustomerOptions === "CUSTOMER_TAGS" && (
            <CustomerTagsPopover
              customerTags={applyCustomerValue as string[]}
            />
          )}
          {applyCustomerOptions === "LOGGED_IN_CUSTOMERS" &&
            "Logged-in customers"}
          {applyCustomerOptions === "SPECIFIC_CUSTOMERS" &&
            "Specific customers"}
        </IndexTable.Cell>
        <IndexTable.Cell>
          <Text as="span" variant="bodyMd" numeric>
            {priority}
          </Text>
        </IndexTable.Cell>
        <IndexTable.Cell className="w-[10%]">
          {renderActions(id.toString())}
        </IndexTable.Cell>
      </IndexTable.Row>
    ),
  );

  const emptyStateMarkup = (
    <EmptyState
      heading="No rule in the list"
      image="https://cdn.shopify.com/s/files/1/0584/0954/9901/files/EmptyStateBanner.svg?v=1749000349"
    >
      <p>Net Terms allows you to set payment terms for B2B customer</p>
    </EmptyState>
  );

  const promotedBulkActions =
    selectedResources.length > 0
      ? [
          {
            content: "Activate",
            onAction: handleBulkActivate,
          },
          {
            content: "Deactivate",
            onAction: handleBulkDeactivate,
          },
          {
            content: "Delete",
            destructive: true,
            onAction: handleBulkDelete,
          },
        ]
      : [];

  const handleFiltersClearAll = useCallback(() => {}, []);

  const handleTabChange = useCallback(
    (selectedTabIndex: number) => {
      setSelectedTab(selectedTabIndex);
      setCurrentPage(1);
      clearSelection(); // Clear selection when changing tabs
    },
    [clearSelection],
  );

  return (
    <Page
      title="Net terms list"
      backAction={{
        content: "Back",
        onAction: handleBack,
      }}
      primaryAction={{
        content: "Create new rule",
        onAction: handleCreateNew,
      }}
    >
      <Box paddingBlockEnd="400">
        <Layout>
          <Layout.Section>
            {loaderData.netTerms.length > 0 ? (
              <Card padding="0">
                <IndexFilters
                  loading={navigation.state !== "idle"}
                  onQueryChange={() => {}}
                  onQueryClear={() => {}}
                  tabs={tabs}
                  selected={selectedTab}
                  onSelect={handleTabChange}
                  onClearAll={handleFiltersClearAll}
                  mode={mode}
                  setMode={setMode}
                  canCreateNewView={false}
                  filters={[]}
                  hideFilters
                  hideQueryField
                />
                <IndexTable
                  resourceName={resourceName}
                  itemCount={filteredNetTerms.length}
                  selectedItemsCount={
                    allResourcesSelected ? "All" : selectedResources.length
                  }
                  onSelectionChange={handleSelectionChange}
                  sortable={[false, false, false, false, false]}
                  sortDirection={sortColumn?.direction}
                  sortColumnIndex={sortColumn?.headingIndex}
                  onSort={(headingIndex, direction) => {
                    setSortColumn({ headingIndex, direction });
                  }}
                  headings={[
                    { title: "Name" },
                    { title: "" },
                    { title: "Customer group(s)" },
                    { title: "Priority" },
                    { title: "Action", alignment: "end" },
                  ]}
                  promotedBulkActions={promotedBulkActions}
                  pagination={{
                    hasNext: indexOfLastItem < filteredNetTerms.length,
                    hasPrevious: indexOfFirstItem > 0,
                    onNext: () => {
                      setCurrentPage((currentPage) => currentPage + 1);
                    },
                    onPrevious: () => {
                      setCurrentPage((currentPage) => currentPage - 1);
                    },
                  }}
                >
                  {rowMarkup}
                </IndexTable>
              </Card>
            ) : (
              <Card>{emptyStateMarkup}</Card>
            )}
          </Layout.Section>
        </Layout>
      </Box>

      <Modal
        open={showDeleteModal}
        onClose={handleCancelDelete}
        title="Delete selected net terms rule?"
        primaryAction={{
          content: "Delete",
          destructive: true,
          onAction: handleConfirmDelete,
        }}
        secondaryActions={[
          {
            content: "Cancel",
            onAction: handleCancelDelete,
          },
        ]}
      >
        <Modal.Section>
          <BlockStack gap="400">
            <Text as="p" variant="bodyMd">
              This can't be undone. Are you sure you want to delete the selected
              rule?
            </Text>
          </BlockStack>
        </Modal.Section>
      </Modal>
    </Page>
  );
}

function CustomerTagsPopover({ customerTags }: { customerTags: string[] }) {
  const [popoverActive, setPopoverActive] = useState(false);

  return (
    <Popover
      active={popoverActive}
      activator={
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            width: "fit-content",
          }}
        >
          <Button
            disclosure
            variant="monochromePlain"
            onClick={() => setPopoverActive(!popoverActive)}
          >
            {`${customerTags.length} customer tags`}
          </Button>
        </div>
      }
      autofocusTarget="first-node"
      preferredAlignment="left"
      onClose={() => setPopoverActive(false)}
    >
      <ActionList
        actionRole="menuitem"
        items={customerTags.map((tag) => ({
          content: tag,
        }))}
      />
    </Popover>
  );
}
