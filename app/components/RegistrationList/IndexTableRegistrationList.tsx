import { useFetcher } from "@remix-run/react";
import { Modal, TitleBar } from "@shopify/app-bridge-react";
import type { TabProps } from "@shopify/polaris";
import {
  Badge,
  Box,
  Button,
  Card,
  Divider,
  EmptySearchResult,
  // EmptyState,
  Icon,
  IndexFilters,
  IndexTable,
  InlineStack,
  Text,
  Tooltip,
  // useBreakpoints,
  useIndexResourceState,
  useSetIndexFiltersMode,
} from "@shopify/polaris";
import {
  CheckCircleIcon,
  DeleteIcon,
  DisabledIcon,
  ViewIcon,
} from "@shopify/polaris-icons";
import { useField } from "@shopify/react-form";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "~/styles/IndexTableListFilter.css";
import { getCustomerFieldFromAnswer, getFullAnswers } from "~/utils/helper";
import type { B2bCustomer, Form } from "~/utils/interfaces/registration";
import { FormDetailRegistrationListModal } from "./FormDetailRegistrationListModal";

interface IProps {
  customers: B2bCustomer[];
  forms: Form[];
  onPageDataChange?: (data: {
    currentCustomers: B2bCustomer[];
    filteredCustomers: B2bCustomer[];
    selectedCustomers: B2bCustomer[];
  }) => void;
}

export function IndexTableRegistrationList({
  customers,
  forms,
  onPageDataChange,
}: IProps) {
  const fetcher = useFetcher();

  const [viewingCustomerId, setViewingCustomerId] = useState<
    undefined | number
  >(undefined);

  const [deletingCustomerIds, setDeletingCustomerIds] = useState<number[]>([]);

  const itemStrings = [
    {
      id: 1,
      active: "All",
      badge: customers.length.toString(),
    },
    {
      id: 2,
      active: "Pending",
      badge: customers.filter((i) => i.status === "pending").length.toString(),
    },
    {
      id: 3,
      active: "Approved",
      badge: customers.filter((i) => i.status === "approved").length.toString(),
    },
    {
      id: 4,
      active: "Reject",
      badge: customers.filter((i) => i.status === "rejected").length.toString(),
    },
  ];

  const tabs: TabProps[] = itemStrings.map((item, index) => ({
    index,
    id: `${item}-${index}`,
    content: item.active,
    badge: item.badge,
    isLocked: index === 0,
    onAction: () => {},
  }));

  const { mode, setMode } = useSetIndexFiltersMode();

  const onHandleCancel = () => {
    setQueryValue("");
  };

  const [queryValue, setQueryValue] = useState("");
  const searchLoading = useField(false);

  useEffect(() => {
    searchLoading.onChange(true);
    const timeout = setTimeout(() => {
      searchLoading.onChange(false);
    }, 500);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line
  }, [queryValue]);

  const handleFiltersQueryChange = (value: string) => {
    setQueryValue(value);
  };

  const handleFiltersClearAll = useCallback(() => {}, []);

  const handleSubmit = (action: string, ids?: number[]) => {
    fetcher.submit(
      {
        action,
        data: { ids: (ids ?? selectedResources.map((id) => +id)).slice(0, 10) },
      },
      {
        method: "POST",
        encType: "application/json",
      },
    );
  };

  const [selectedTab, setSelectedTab] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);

  const itemsPerPage = 5;
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;

  const filteredCustomers = useMemo(() => {
    return customers
      ?.filter((item) => {
        const { status } = item;

        switch (selectedTab) {
          case 0:
            return true;
          case 1:
            return status === "pending";
          case 2:
            return status === "approved";
          case 3:
            return status === "rejected";
          default:
            return true;
        }
      })
      .filter((item) => {
        if (!queryValue) return true;
        const { email } = item;
        const firstName = getCustomerFieldFromAnswer(item, "firstName");
        const lastName = getCustomerFieldFromAnswer(item, "lastName");
        return (
          email.includes(queryValue) ||
          queryValue
            .split(/\s+/)
            .every(
              (item) =>
                firstName?.toLowerCase()?.includes(item?.toLowerCase()) ||
                lastName?.toLowerCase()?.includes(item?.toLowerCase()),
            )
        );
      });
  }, [queryValue, selectedTab, customers]);

  const currentCustomers = useMemo(() => {
    return filteredCustomers.slice(indexOfFirstItem, indexOfLastItem);
  }, [filteredCustomers, indexOfFirstItem, indexOfLastItem]);

  const resourceName = {
    singular: "name",
    plural: "registration",
  };

  const {
    selectedResources,
    allResourcesSelected,
    handleSelectionChange,
    clearSelection,
  } = useIndexResourceState(
    customers.map((item) => ({ ...item, id: item.id.toString() })),
  );

  const selectedCustomers = useMemo(() => {
    if (!selectedResources.length) return [];
    const selectedIds = new Set(selectedResources);
    return customers.filter((customer) =>
      selectedIds.has(customer.id.toString()),
    );
  }, [customers, selectedResources]);

  const onPageDataChangeRef = useRef(onPageDataChange);
  useEffect(() => {
    onPageDataChangeRef.current = onPageDataChange;
  }, [onPageDataChange]);

  useEffect(() => {
    onPageDataChangeRef.current?.({
      currentCustomers,
      filteredCustomers,
      selectedCustomers,
    });
  }, [currentCustomers, filteredCustomers, selectedCustomers]);

  const promotedBulkActions = [
    {
      content: "Approve",
      onAction: () => {
        handleSubmit("approve");
      },
      disabled: fetcher.state !== "idle",
    },
    {
      content: "Reject",
      onAction: () => {
        handleSubmit("reject");
      },
      disabled: fetcher.state !== "idle",
    },
    {
      content: "Delete ",
      onAction: () => {
        confirmDelete(selectedResources.map((id) => +id));
      },
      disabled: fetcher.state !== "idle",
    },
  ];

  const submitting = fetcher.state !== "idle";
  const checkLoading = (action: string, id?: number) => {
    return (
      submitting &&
      (fetcher.json as any)?.action?.startsWith(action) &&
      (id ? (fetcher.json as any)?.data?.ids?.includes(id) : true)
    );
  };

  const confirmDelete = (ids: number[]) => {
    setDeletingCustomerIds(ids);
    shopify.modal.show("delete-customer-modal");
  };

  useEffect(() => {
    clearSelection();
  }, [selectedTab, clearSelection]);

  useEffect(() => {
    if (fetcher.state === "idle") {
      shopify.modal.hide("delete-customer-modal");
      clearSelection();
    }
    // eslint-disable-next-line
  }, [fetcher.state]);

  return (
    <>
      <Card roundedAbove="xs" padding="0">
        <IndexFilters
          queryValue={queryValue}
          queryPlaceholder="Searching in all"
          onQueryChange={handleFiltersQueryChange}
          onQueryClear={() => setQueryValue("")}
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
          cancelAction={{
            onAction: onHandleCancel,
            disabled: false,
            loading: false,
          }}
          loading={fetcher.state !== "idle" || searchLoading.value}
        />
        <div className="relative">
          <IndexTable
            // condensed={useBreakpoints().xsDown}
            loading={fetcher.state !== "idle"}
            resourceName={resourceName}
            itemCount={filteredCustomers.length}
            selectedItemsCount={
              allResourcesSelected ? "All" : selectedResources.length
            }
            promotedBulkActions={promotedBulkActions}
            onSelectionChange={handleSelectionChange}
            headings={[
              { title: "Customer name" },
              { title: "Email" },
              { title: "Status" },
              { title: "Action", alignment: "end" },
            ]}
            pagination={{
              hasNext: indexOfLastItem < filteredCustomers.length,
              hasPrevious: indexOfFirstItem > 0,
              onNext: () => {
                setCurrentPage((currentPage) => currentPage + 1);
              },
              onPrevious: () => {
                setCurrentPage((currentPage) => currentPage - 1);
              },
            }}
            emptyState={emptyStateMarkup}
          >
            {currentCustomers.map((customer, index) => {
              const { id, email, status } = customer;
              const latestForm = forms.find(
                (f) => f.id === (customer.form as any)?.id,
              );
              const fullAnswers = getFullAnswers(customer, latestForm);
              const firstName = fullAnswers.find(
                (item) => item.config?.saveAs === "firstName",
              )?.value;
              const lastName = fullAnswers.find(
                (item) => item.config?.saveAs === "lastName",
              )?.value;
              return (
                <IndexTable.Row
                  key={id}
                  id={id.toString()}
                  selected={selectedResources.includes(id.toString())}
                  position={index}
                >
                  <IndexTable.Cell className="w-[30%]">
                    <Box paddingBlock="200" width="300px">
                      <InlineStack gap="200" wrap={false} blockAlign="start">
                        <Text
                          variant="bodyMd"
                          fontWeight="medium"
                          as="span"
                          truncate
                        >
                          {[firstName || "", lastName || ""].join(" ")}
                        </Text>

                        <Tooltip content="View">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setViewingCustomerId(id);
                              shopify.modal.show("form-b2b-customer-modal");
                            }}
                          >
                            <Icon source={ViewIcon} tone="subdued" />
                          </button>
                        </Tooltip>
                      </InlineStack>
                    </Box>
                  </IndexTable.Cell>
                  <IndexTable.Cell className="w-[30%]">
                    <Box width="180px">
                      <Text variant="bodyMd" as="span" truncate>
                        {email}
                      </Text>
                    </Box>
                  </IndexTable.Cell>
                  <IndexTable.Cell>
                    <Badge
                      tone={
                        status === "approved"
                          ? "success"
                          : status === "pending"
                            ? "attention"
                            : undefined
                      }
                    >
                      {status[0].toUpperCase() + status.slice(1)}
                    </Badge>
                  </IndexTable.Cell>
                  <IndexTable.Cell>
                    <div onClick={(e) => e.stopPropagation()}>
                      <InlineStack
                        gap="100"
                        blockAlign="center"
                        align="end"
                        wrap={false}
                      >
                        <Tooltip content="Approve">
                          <Button
                            disabled={
                              submitting || customer.status === "approved"
                            }
                            loading={checkLoading("approve", id)}
                            icon={CheckCircleIcon}
                            variant="plain"
                            tone="success"
                            onClick={() => {
                              handleSubmit("approve", [id]);
                            }}
                          />
                        </Tooltip>

                        <Tooltip content="Reject">
                          <Button
                            disabled={
                              submitting || customer.status !== "pending"
                            }
                            loading={checkLoading("reject", id)}
                            icon={DisabledIcon}
                            variant="plain"
                            onClick={() => {
                              handleSubmit("reject", [id]);
                            }}
                          />
                        </Tooltip>

                        <Tooltip content="Delete">
                          <Button
                            disabled={submitting}
                            loading={checkLoading("delete", id)}
                            icon={DeleteIcon}
                            variant="plain"
                            tone="critical"
                            onClick={() => {
                              confirmDelete([id]);
                            }}
                          />
                        </Tooltip>
                      </InlineStack>
                    </div>
                  </IndexTable.Cell>
                </IndexTable.Row>
              );
            })}
          </IndexTable>

          {fetcher.state !== "idle" && (
            <div className="absolute top-0 left-0 w-full h-full z-50 cursor-not-allowed"></div>
          )}
        </div>

        {viewingCustomerId && (
          <FormDetailRegistrationListModal
            customer={
              customers.find((i) => i.id === viewingCustomerId) as B2bCustomer
            }
            latestForm={forms.find(
              (f) =>
                f.id ===
                (customers.find((c) => c.id === viewingCustomerId)?.form as any)
                  ?.id,
            )}
          />
        )}
      </Card>
      <Modal id="delete-customer-modal" variant="base">
        <TitleBar title="Delete user"></TitleBar>
        <>
          <Box padding="300">
            <Text as="h3" variant="bodyMd">
              You can choose to delete{" "}
              {deletingCustomerIds.length > 1
                ? "customer profiles"
                : "this customer profile"}{" "}
              in our app only or both in our app and from Shopify admin
            </Text>
          </Box>
        </>
        <Divider />

        <Box padding="400">
          <InlineStack align="end" gap={"400"}>
            <Button
              variant="secondary"
              tone="critical"
              loading={checkLoading("delete-on-app")}
              onClick={() => {
                handleSubmit("delete-on-app", deletingCustomerIds);
              }}
              disabled={fetcher.state !== "idle"}
            >
              Delete from app
            </Button>
            <Button
              loading={checkLoading("delete-on-both")}
              variant="primary"
              tone="critical"
              onClick={() => {
                handleSubmit("delete-on-both", deletingCustomerIds);
              }}
              disabled={fetcher.state !== "idle"}
            >
              Delete from both
            </Button>
          </InlineStack>
        </Box>
      </Modal>
    </>
  );
}

const emptyStateMarkup = (
  <EmptySearchResult
    title={"No customers yet"}
    description={"Try changing the filters or search term"}
    withIllustration
  />
);
