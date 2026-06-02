import type { IndexFiltersProps } from "@shopify/polaris";
import {
  ActionList,
  Box,
  Button,
  Card,
  IndexFilters,
  IndexTable,
  InlineStack,
  Popover,
  Text,
  // useIndexResourceState,
} from "@shopify/polaris";
import { ViewIcon } from "@shopify/polaris-icons";
import { useCallback, useMemo, useState } from "react";
import { ModalSetting } from "../customModal/modalSetting";
import { useFieldArray } from "react-hook-form";
import type { Country, CollectionData } from "~/interfaces/taxDisplay";

export default function IndexFiltersTax({
  collections,
}: {
  collections: CollectionData[];
}) {
  const collectionOptions: { value: string; label: string }[] = collections.map(
    (collectionItem) => {
      return {
        value: collectionItem.id,
        label: collectionItem.title,
      };
    },
  );
  const { fields: countries, update } = useFieldArray({
    name: "country",
  });

  const [queryValue, setQueryValue] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [activeSettingsTaxModal, setActiveSettingsTaxModal] = useState(false);
  // const { selectedResources, allResourcesSelected, handleSelectionChange } =
  //   useIndexResourceState(countries);
  const [index, setIndex] = useState(0);
  const [sortColumn, setSortColumn] = useState<{
    headingIndex: number;
    direction: "ascending" | "descending";
  }>();

  const filteredCountries = useMemo(() => {
    if (queryValue === "") {
      return countries as Country[];
    }
    return (countries as Country[]).filter((country) =>
      country?.name?.toLowerCase().includes(queryValue.toLowerCase()),
    );
  }, [queryValue, countries]);

  // Apply sorting to filtered countries
  const sortedCountries = useMemo(() => {
    if (!sortColumn) {
      return filteredCountries;
    }

    const sorted = [...filteredCountries].sort((a, b) => {
      if (sortColumn.headingIndex === 0) {
        // Sort by Region (name)
        const nameA = a.name?.toLowerCase() || "";
        const nameB = b.name?.toLowerCase() || "";
        if (nameA < nameB) {
          return sortColumn.direction === "ascending" ? -1 : 1;
        }
        if (nameA > nameB) {
          return sortColumn.direction === "ascending" ? 1 : -1;
        }
        return 0;
      } else if (sortColumn.headingIndex === 1) {
        // Sort by Tax rate
        const taxA = a.tax_rates || 0;
        const taxB = b.tax_rates || 0;
        if (taxA < taxB) {
          return sortColumn.direction === "ascending" ? -1 : 1;
        }
        if (taxA > taxB) {
          return sortColumn.direction === "ascending" ? 1 : -1;
        }
        return 0;
      }
      return 0;
    });

    return sorted;
  }, [filteredCountries, sortColumn]);

  const totalItems = sortedCountries.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;

  const currentItems: Country[] = sortedCountries.slice(
    indexOfFirstItem,
    indexOfLastItem,
  );

  const handleFiltersQueryChange = useCallback((value: string) => {
    setQueryValue(value);
    setCurrentPage(1);
  }, []);

  const handleQueryValueRemove = useCallback(() => {
    setQueryValue("");
    setCurrentPage(1);
  }, []);

  const handleChangeSettingsTaxModal = useCallback(
    (country: Country, code: string) => {
      const actualIndex = countries.findIndex((c) => c.id === country.id);
      setIndex(actualIndex);
      setActiveSettingsTaxModal((prev) => !prev);
    },
    [countries],
  );

  const handleCloseSettingsTaxModal = useCallback(() => {
    setActiveSettingsTaxModal(false);
  }, []);

  const handleSort = useCallback(
    (headingIndex: number, direction: "ascending" | "descending") => {
      setSortColumn({
        headingIndex,
        direction,
      });
    },
    [],
  );

  const resourceName = {
    singular: "tax",
    plural: "tax",
  };

  const handleSaveSettings = useCallback(
    (index: number, updatedCountry: any) => {
      update(index, updatedCountry);
    },
    [update],
  );

  const [popoverActive, setPopoverActive] = useState<{
    [key: string]: boolean;
  }>({});

  const togglePopoverActive = useCallback((countryId: string) => {
    setPopoverActive((prev) => ({
      ...prev,
      [countryId]: !prev[countryId],
    }));
  }, []);

  const closePopover = useCallback((countryId: string) => {
    setPopoverActive((prev) => ({
      ...prev,
      [countryId]: false,
    }));
  }, []);

  const ViewActions = useCallback(
    ({ fnOpenModal }: { fnOpenModal: () => void }) => {
      return (
        <Button
          icon={ViewIcon}
          variant="plain"
          onClick={() => {
            fnOpenModal();
          }}
          accessibilityLabel="View tax settings"
        />
      );
    },
    [],
  );

  const rowMarkup = useMemo(
    () =>
      currentItems.map(({ id, name, tax_rates, code }, displayIndex) => (
        <IndexTable.Row
          id={id}
          key={id}
          // selected={selectedResources?.includes(id)}
          position={displayIndex}
        >
          <IndexTable.Cell>
            <InlineStack gap="200" align="start" blockAlign="center">
              <span className="flex w-[40px] h-[25px] rounded-[4px] overflow-hidden shadow-sm border-[1px] border-solid border-[#E3E3E3]">
                <img
                  className="flex w-full h-full object-cover object-center"
                  src={`https://flagcdn.com/${code.toLowerCase()}.svg`}
                  alt={`${name} flag`}
                />
              </span>
              <Text as="span" variant="bodyMd">
                {name}
              </Text>
            </InlineStack>
          </IndexTable.Cell>

          <IndexTable.Cell>
            <Text as="span" variant="bodyMd">
              {tax_rates !== 0 ? `${tax_rates * 100}%` : "__"}
            </Text>
          </IndexTable.Cell>

          <IndexTable.Cell>
            {(() => {
              const country = currentItems[displayIndex];
              const collections = country?.collectionData || [];

              if (collections.length === 0) {
                return "__";
              }

              return (
                <Popover
                  active={popoverActive[id]}
                  activator={
                    <Button
                      variant="monochromePlain"
                      onClick={() => togglePopoverActive(id)}
                      disclosure
                    >
                      {`${collections.length} tax override${collections.length > 1 ? "s" : ""}`}
                    </Button>
                  }
                  autofocusTarget="first-node"
                  onClose={() => closePopover(id)}
                >
                  <ActionList
                    actionRole="menuitem"
                    items={collections
                      .slice(0, 2)
                      .map((collection: CollectionData) => ({
                        content: `${collection.title}: ${collection.tax_rate}%`,
                      }))}
                  />
                  {collections.length > 2 && (
                    <Box paddingInlineStart="300" paddingBlockEnd="200">
                      <Button
                        variant="plain"
                        onClick={() => {
                          handleChangeSettingsTaxModal(
                            currentItems[displayIndex],
                            code,
                          );
                          closePopover(id);
                        }}
                      >
                        Show more
                      </Button>
                    </Box>
                  )}
                </Popover>
              );
            })()}
          </IndexTable.Cell>

          <IndexTable.Cell className="w-[8%]">
            <div onClick={(e) => e.stopPropagation()}>
              <ViewActions
                fnOpenModal={() => {
                  handleChangeSettingsTaxModal(
                    currentItems[displayIndex],
                    code,
                  );
                  closePopover(id);
                }}
              />
            </div>
          </IndexTable.Cell>
        </IndexTable.Row>
      )),
    [
      currentItems,
      popoverActive,
      togglePopoverActive,
      closePopover,
      handleChangeSettingsTaxModal,
      ViewActions,
    ],
  );

  return (
    <>
      <Card roundedAbove="xs" padding="0">
        <IndexFilters
          queryValue={queryValue}
          queryPlaceholder="Search"
          onQueryChange={handleFiltersQueryChange}
          onQueryClear={handleQueryValueRemove}
          tabs={[]}
          selected={0}
          filters={[]}
          onClearAll={() => {}}
          mode={"FILTERING" as IndexFiltersProps["mode"]}
          setMode={() => {}}
          hideFilters
        />
        <IndexTable
          resourceName={resourceName}
          itemCount={currentItems.length}
          selectable={false}
          headings={[
            { title: "Region" },
            { title: "Tax base" },
            { title: "Tax override" },
            { title: "", alignment: "end" },
          ]}
          sortable={[true, true, false]}
          sortDirection={sortColumn?.direction}
          sortColumnIndex={sortColumn ? sortColumn.headingIndex : undefined}
          onSort={handleSort}
          pagination={{
            hasNext: currentPage < totalPages,
            hasPrevious: currentPage > 1,
            onNext: () => setCurrentPage(currentPage + 1),
            onPrevious: () => setCurrentPage(currentPage - 1),
          }}
        >
          {rowMarkup}
        </IndexTable>
      </Card>
      {activeSettingsTaxModal && (
        <ModalSetting
          activeSettingsTaxModal={activeSettingsTaxModal}
          handleChangeSettingsTaxModal={handleCloseSettingsTaxModal}
          index={index}
          onSave={handleSaveSettings}
          collectionOptions={collectionOptions}
        />
      )}
    </>
  );
}
