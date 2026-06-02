import {
  json,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
} from "@remix-run/node";
import {
  useActionData,
  useLoaderData,
  useNavigate,
  useNavigation,
  useSubmit,
} from "@remix-run/react";
import { Modal, TitleBar, useAppBridge } from "@shopify/app-bridge-react";
import type { TabProps } from "@shopify/polaris";
import {
  Badge,
  Box,
  Button,
  ButtonGroup,
  Card,
  EmptyState,
  Frame,
  IndexFilters,
  IndexTable,
  Page,
  Text,
  Toast,
  useIndexResourceState,
  useSetIndexFiltersMode,
} from "@shopify/polaris";
import { DeleteIcon, DuplicateIcon, EditIcon } from "@shopify/polaris-icons";
import React, { useCallback, useState } from "react";
import prisma from "~/services/db.server";
import { authenticate } from "~/services/shopify.server";

// Loader to fetch all auto tag rules
export async function loader({ request }: LoaderFunctionArgs) {
  const { session } = await authenticate.admin(request);

  try {
    const autoTagRules = await prisma.autoTagRule.findMany({
      where: {
        shop: session.shop,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return json({
      autoTagRules: autoTagRules.map((rule) => ({
        ...rule,
        conditions: rule.conditions as any,
        actions: rule.actions as any,
      })),
    });
  } catch (error) {
    console.error("Error loading auto tag rules:", error);
    return json({ autoTagRules: [] });
  }
}

// Action to handle bulk operations
export async function action({ request }: ActionFunctionArgs) {
  const { session } = await authenticate.admin(request);

  if (request.method !== "POST") {
    return json({ error: "Method not allowed" }, { status: 405 });
  }

  try {
    const formData = await request.formData();
    const actionType = formData.get("actionType") as string;
    const selectedIds = JSON.parse(formData.get("selectedIds") as string);

    switch (actionType) {
      case "delete":
        await prisma.autoTagRule.deleteMany({
          where: {
            id: { in: selectedIds.map((id: string) => parseInt(id)) },
            shop: session.shop,
          },
        });
        return json({
          success: true,
          message: `Successfully deleted ${selectedIds.length} auto tag rule(s)`,
        });

      case "activate":
        await prisma.autoTagRule.updateMany({
          where: {
            id: { in: selectedIds.map((id: string) => parseInt(id)) },
            shop: session.shop,
          },
          data: { status: "ACTIVE" },
        });
        return json({
          success: true,
          message: `Successfully activated ${selectedIds.length} auto tag rule(s)`,
        });

      case "deactivate":
        await prisma.autoTagRule.updateMany({
          where: {
            id: { in: selectedIds.map((id: string) => parseInt(id)) },
            shop: session.shop,
          },
          data: { status: "INACTIVE" },
        });
        return json({
          success: true,
          message: `Successfully deactivated ${selectedIds.length} auto tag rule(s)`,
        });

      default:
        return json({ error: "Invalid action type" }, { status: 400 });
    }
  } catch (error) {
    console.error("Error performing bulk action:", error);
    return json({ error: "Failed to perform action" }, { status: 500 });
  }
}

const AutoTagList = () => {
  const { autoTagRules } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const navigate = useNavigate();
  const navigation = useNavigation();
  const submit = useSubmit();
  const [toastActive, setToastActive] = useState(false);
  const shopify = useAppBridge();
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);
  const [pendingBulkDeleteIds, setPendingBulkDeleteIds] = useState<
    string[] | null
  >(null);

  const resourceName = {
    singular: "auto tag rule",
    plural: "auto tag rules",
  };

  const {
    selectedResources,
    allResourcesSelected,
    handleSelectionChange,
    clearSelection,
  } = useIndexResourceState(autoTagRules);

  // Tabs: All, Activated, Deactivated
  const [selectedTab, setSelectedTab] = useState(0);
  const tabs: TabProps[] = [
    { id: "all", content: "All" },
    { id: "activated", content: "Activated" },
    { id: "deactivated", content: "Deactivated" },
  ];

  // Optional query state for IndexFilters (not used to filter yet)
  const [queryValue, setQueryValue] = useState("");
  const handleFiltersQueryChange = useCallback(
    (value: string) => setQueryValue(value),
    [],
  );

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Required props for IndexFilters
  const { mode, setMode } = useSetIndexFiltersMode();
  const filters: any[] = [];
  const handleFiltersClearAll = useCallback(() => {
    setQueryValue("");
  }, []);

  // Compute filtered rules based on selected tab
  const filteredRules = React.useMemo(() => {
    switch (selectedTab) {
      case 1:
        return autoTagRules.filter((r: any) => r.status === "ACTIVE");
      case 2:
        return autoTagRules.filter((r: any) => r.status === "INACTIVE");
      default:
        return autoTagRules;
    }
  }, [autoTagRules, selectedTab]);

  // Pagination logic
  const totalItems = filteredRules.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedRules = filteredRules.slice(startIndex, endIndex);

  // Reset to first page when filters change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [selectedTab]);

  // Pagination handlers
  const handleNextPage = useCallback(() => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  }, [currentPage, totalPages]);

  const handlePreviousPage = useCallback(() => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  }, [currentPage]);

  // Handle bulk actions
  const handleBulkAction = useCallback(
    (actionType: string) => {
      const formData = new FormData();
      formData.append("actionType", actionType);
      formData.append("selectedIds", JSON.stringify(selectedResources));
      submit(formData, { method: "post" });
      clearSelection();
    },
    [selectedResources, submit, clearSelection],
  );

  // Handle individual delete action
  const handleDeleteRule = useCallback(
    (ruleId: number) => {
      const formData = new FormData();
      formData.append("actionType", "delete");
      formData.append("selectedIds", JSON.stringify([ruleId.toString()]));
      submit(formData, { method: "post" });
    },
    [submit],
  );

  // Show confirm modal before deleting a rule
  const openConfirmDelete = useCallback(
    (ruleId: number) => {
      setPendingDeleteId(ruleId);
      shopify.modal.show("confirm-delete-modal");
    },
    [shopify],
  );

  const confirmDelete = useCallback(() => {
    if (pendingBulkDeleteIds && pendingBulkDeleteIds.length > 0) {
      const formData = new FormData();
      formData.append("actionType", "delete");
      formData.append("selectedIds", JSON.stringify(pendingBulkDeleteIds));
      submit(formData, { method: "post" });
      clearSelection();
    } else if (pendingDeleteId != null) {
      handleDeleteRule(pendingDeleteId);
    }
    setPendingDeleteId(null);
    setPendingBulkDeleteIds(null);
    shopify.modal.hide("confirm-delete-modal");
  }, [
    pendingBulkDeleteIds,
    pendingDeleteId,
    submit,
    clearSelection,
    handleDeleteRule,
    shopify,
  ]);

  const cancelDelete = useCallback(() => {
    setPendingDeleteId(null);
    setPendingBulkDeleteIds(null);
    shopify.modal.hide("confirm-delete-modal");
  }, [shopify]);

  // Show toast message when action completes
  React.useEffect(() => {
    if (actionData && "success" in actionData && actionData.success) {
      setToastActive(true);
    }
  }, [actionData]);

  const toggleToastActive = useCallback(
    () => setToastActive((active) => !active),
    [],
  );

  // Format event start for display
  const formatEventStart = (eventStart: string) => {
    const eventMap: { [key: string]: string } = {
      customer_created: "Customer Created",
      order_created: "Order Created",
      order_paid: "Order Paid",
      order_fulfilled: "Order Fulfilled",
      order_canceled: "Order Canceled",
    };
    return eventMap[eventStart] || eventStart;
  };

  // Get status badge
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "ACTIVE":
        return <Badge tone="success">Activated</Badge>;
      case "INACTIVE":
        return <Badge tone="new">Deactivated</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const rowMarkup = paginatedRules.map((rule, index) => (
    <IndexTable.Row
      id={rule.id.toString()}
      key={rule.id}
      selected={selectedResources
        .map((item) => item.toString())
        .includes(rule.id.toString())}
      position={index}
    >
      <IndexTable.Cell>
        <Text variant="bodyMd" fontWeight="bold" as="span">
          {rule.ruleName}
        </Text>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Text as="span" alignment="center" numeric>
          {rule.priority}
        </Text>
      </IndexTable.Cell>
      <IndexTable.Cell>{formatEventStart(rule.eventStart)}</IndexTable.Cell>
      {/* <IndexTable.Cell>{getFirstTag(rule.actions)}</IndexTable.Cell> */}
      <IndexTable.Cell>{getStatusBadge(rule.status)}</IndexTable.Cell>
      {/* <IndexTable.Cell>{formatDate(rule.createdAt)}</IndexTable.Cell> */}
      <IndexTable.Cell>
        <div onClick={(e) => e.stopPropagation()}>
          <ButtonGroup>
            <Button
              icon={EditIcon}
              variant="plain"
              onClick={() => navigate(`/app/auto-tag/${rule.id}`)}
            />
            <Button
              icon={DuplicateIcon}
              variant="plain"
              onClick={() =>
                navigate(`/app/auto-tag/${rule.id}?duplicate=true`)
              }
            />
            <Button
              icon={DeleteIcon}
              variant="plain"
              tone="critical"
              onClick={() => openConfirmDelete(rule.id)}
            />
          </ButtonGroup>
        </div>
      </IndexTable.Cell>
    </IndexTable.Row>
  ));

  const promotedBulkActions = [
    {
      content: "Activate rules",
      onAction: () => handleBulkAction("activate"),
    },
    {
      content: "Deactivate rules",
      onAction: () => handleBulkAction("deactivate"),
    },
  ];

  const openConfirmBulkDelete = useCallback(() => {
    if (selectedResources.length === 0) return;
    setPendingBulkDeleteIds(selectedResources.map((id: any) => id.toString()));
    shopify.modal.show("confirm-delete-modal");
  }, [selectedResources, shopify]);

  const bulkActions = [
    {
      icon: DeleteIcon,
      destructive: true,
      content: "Delete rules",
      onAction: openConfirmBulkDelete,
    },
  ];

  const toastMarkup = toastActive ? (
    <Toast
      content={
        actionData && "message" in actionData
          ? actionData.message
          : "Action completed"
      }
      onDismiss={toggleToastActive}
    />
  ) : null;

  return (
    <Frame>
      <Page
        title="Auto tag rules"
        primaryAction={{
          content: "Create rule",
          onAction: () => navigate("/app/auto-tag/new"),
        }}
        backAction={{
          content: "Go back",
          url: "/app/order",
        }}
      >
        <Box paddingBlockEnd="400">
          <Card padding="0">
            {autoTagRules.length === 0 ? (
              <EmptyState
                image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
                heading="No auto tag rules in the list"
                children={<p>Create your first auto tag rule.</p>}
              />
            ) : (
              <>
                <IndexFilters
                  tabs={tabs}
                  selected={selectedTab}
                  onSelect={setSelectedTab}
                  queryValue={queryValue}
                  queryPlaceholder="Search"
                  onQueryChange={handleFiltersQueryChange}
                  onQueryClear={() => setQueryValue("")}
                  mode={mode}
                  setMode={setMode}
                  filters={filters}
                  onClearAll={handleFiltersClearAll}
                  canCreateNewView={false}
                  hideFilters
                  hideQueryField
                />
                <IndexTable
                  resourceName={resourceName}
                  itemCount={totalItems}
                  selectedItemsCount={
                    allResourcesSelected ? "All" : selectedResources.length
                  }
                  bulkActions={bulkActions}
                  promotedBulkActions={promotedBulkActions}
                  onSelectionChange={handleSelectionChange}
                  loading={navigation.state === "submitting"}
                  headings={[
                    { title: "Rule Name" },
                    { title: "Priority", alignment: "center" },
                    { title: "Trigger Event" },
                    // { title: "Tags" },
                    { title: "Status" },
                    // { title: "Created" },
                    { title: "Actions" },
                  ]}
                  pagination={{
                    hasNext: currentPage < totalPages,
                    hasPrevious: currentPage > 1,
                    onNext: handleNextPage,
                    onPrevious: handlePreviousPage,
                  }}
                >
                  {rowMarkup}
                </IndexTable>
              </>
            )}
          </Card>
        </Box>
      </Page>
      {/* Confirm delete modal */}
      <Modal id="confirm-delete-modal">
        <div className="p-5">
          <p>
            Deleting auto tag rule(s) can‘t be undone. Are you sure you want to
            proceed?
          </p>
        </div>
        <TitleBar
          title={
            pendingBulkDeleteIds && pendingBulkDeleteIds.length > 0
              ? `Delete ${pendingBulkDeleteIds.length} auto tag rules?`
              : "Delete auto tag rule?"
          }
        >
          <button onClick={confirmDelete} variant="primary" tone="critical">
            Delete
          </button>
          <button onClick={cancelDelete}>Cancel</button>
        </TitleBar>
      </Modal>
      {toastMarkup}
    </Frame>
  );
};

export default AutoTagList;
