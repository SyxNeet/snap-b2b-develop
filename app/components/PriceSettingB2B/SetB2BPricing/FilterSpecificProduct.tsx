import { ChoiceList, Filters } from "@shopify/polaris";
import { useCallback, useState } from "react";

export function FilterSpecificProduct() {
  const [collection, setCollection] = useState<string[] | undefined>(undefined);
  const [tag, setTag] = useState<string[] | undefined>(undefined);

  const [queryValue, setQueryValue] = useState<string | undefined>(undefined);

  const handleCollectionChange = useCallback(
    (value: string[]) => setCollection(value),
    [],
  );

  const handleTagChange = useCallback((value: string[]) => setTag(value), []);

  const handleFiltersQueryChange = useCallback(
    (value: string) => setQueryValue(value),
    [],
  );
  const handleCollectionRemove = useCallback(
    () => setCollection(undefined),
    [],
  );
  const handleTagRemove = useCallback(() => setTag(undefined), []);

  const handleQueryValueRemove = useCallback(
    () => setQueryValue(undefined),
    [],
  );
  const handleFiltersClearAll = useCallback(() => {
    handleCollectionRemove();
    handleTagRemove();
    handleQueryValueRemove();
  }, [handleCollectionRemove, handleTagRemove, handleQueryValueRemove]);

  const filters = [
    {
      key: "tag",
      label: "Tag",
      filter: (
        <ChoiceList
          title="Tag"
          titleHidden
          choices={[
            { label: "Enabled", value: "enabled" },
            { label: "Not invited", value: "not invited" },
            { label: "Invited", value: "invited" },
            { label: "Declined", value: "declined" },
          ]}
          selected={tag || []}
          onChange={handleTagChange}
          allowMultiple
        />
      ),
      shortcut: true,
    },
    {
      key: "collection",
      label: "Collection",
      filter: (
        <ChoiceList
          title="Collection"
          titleHidden
          choices={[
            { label: "Enabled", value: "enabled" },
            { label: "Not invited", value: "not invited" },
            { label: "Invited", value: "invited" },
            { label: "Declined", value: "declined" },
          ]}
          selected={collection || []}
          onChange={handleCollectionChange}
          allowMultiple
        />
      ),
      shortcut: true,
    },
  ];

  const appliedFilters = [];

  if (!isEmpty(collection)) {
    const key = "collection";
    appliedFilters.push({
      key,
      label: disambiguateLabel(key, collection),
      onRemove: handleCollectionRemove,
    });
  }

  if (!isEmpty(tag)) {
    const key = "tag";
    appliedFilters.push({
      key,
      label: disambiguateLabel(key, tag),
      onRemove: handleTagRemove,
    });
  }

  return (
    <Filters
      queryValue={queryValue}
      filters={filters}
      appliedFilters={appliedFilters}
      onQueryChange={handleFiltersQueryChange}
      onQueryClear={handleQueryValueRemove}
      onClearAll={handleFiltersClearAll}
      closeOnChildOverlayClick
    />
  );

  function disambiguateLabel(key: string, value: any) {
    switch (key) {
      case "tag":
        return value?.map((val: string) => `Customer ${val}`).join(", ");
      case "collection":
        return value?.map((val: string) => `Customer ${val}`).join(", ");
      default:
        return value;
    }
  }

  function isEmpty(
    value: string | string[] | [number, number] | undefined,
  ): boolean {
    if (Array.isArray(value)) {
      return value.length === 0;
    } else {
      return value === "" || value == null;
    }
  }
}
