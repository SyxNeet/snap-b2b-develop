import { ChevronIcon } from "./ChevronIcon";

const itemRender = (_, type, originalElement) => {
  if (type === "prev") {
    return (
      <a className="sb2b__tw-flex sb2b__tw-gap-[8px] sb2b__tw-items-center">
        <ChevronIcon direction="left" />
        <span>{translations?.previous || "Previous"}</span>
      </a>
    );
  }
  if (type === "next") {
    return (
      <a className="sb2b__tw-flex sb2b__tw-gap-[8px] sb2b__tw-items-center">
        <span>{translations?.next || "Next"}</span>
        <ChevronIcon direction="right" />
      </a>
    );
  }
  return originalElement;
};

export function PaginationQuickOrderFormTableProduct({
  applyProductType, // products,
  onNextPage,
  onPrevPage,
  pageInfo,
  translations,
}) {
  return applyProductType === "SPECIFIC_COLLECTIONS" ||
    applyProductType === "ALL_PRODUCTS" ||
    applyProductType === "SPECIFIC_PRODUCTS" ||
    applyProductType === "ONLY_B2B_PRICING" ? (
    <SimplePagination
      pageInfo={pageInfo}
      onNextPage={onNextPage}
      onPrevPage={onPrevPage}
      translations={translations}
    />
  ) : null;
}

const SimplePagination = ({
  pageInfo,
  onNextPage,
  onPrevPage,
  translations,
}) => {
  return (
    <div className="sb2b__tw-flex sb2b__tw-justify-center sb2b__tw-gap-[12px] xs:sb2b__tw-gap-[24px]">
      <button
        className="sb2b__tw-group sb2b__tw-flex sb2b__tw-gap-[8px] sb2b__tw-justify-center sb2b__tw-items-center sb2b__tw-cursor-pointer hover:sb2b__tw-contrast-[0.9] sb2b__tw-text-white sb2b__tw-font-bold sb2b__tw-p-[8px] sb2b__tw-w-[130px] sb2b__tw-rounded-[8px] sb2b__tw-transition-all sb2b__tw-duration-300 disabled:sb2b__tw-opacity-50 disabled:sb2b__tw-cursor-not-allowed active:sb2b__tw-scale-[0.95] active:sb2b__tw-shadow-inner"
        type="button"
        style={{ backgroundColor: "#303030" }}
        disabled={!pageInfo.hasPreviousPage}
        onClick={onPrevPage}
      >
        <ChevronIcon direction="left" color="currentColor" />
        <span className="group-hover:sb2b__tw-pl-[6px] sb2b__tw-transition-all sb2b__tw-duration-300 sb2b__tw-text-[16px] sb2b__tw-font-medium sb2b__tw-text-nowrap">
          {translations?.previous || "Previous"}
        </span>
      </button>

      <button
        className="sb2b__tw-group sb2b__tw-flex sb2b__tw-gap-[8px] sb2b__tw-justify-center sb2b__tw-items-center sb2b__tw-cursor-pointer hover:sb2b__tw-contrast-[0.9] sb2b__tw-text-white sb2b__tw-font-bold sb2b__tw-p-[8px] sb2b__tw-w-[130px] sb2b__tw-rounded-[8px] sb2b__tw-transition-all sb2b__tw-duration-300 disabled:sb2b__tw-opacity-50 disabled:sb2b__tw-cursor-not-allowed active:sb2b__tw-scale-[0.95] active:sb2b__tw-shadow-inner"
        type="button"
        style={{ backgroundColor: "#303030" }}
        disabled={!pageInfo.hasNextPage}
        onClick={onNextPage}
      >
        <span className="group-hover:sb2b__tw-pr-[6px] sb2b__tw-transition-all sb2b__tw-duration-300 sb2b__tw-text-[16px] sb2b__tw-font-medium sb2b__tw-text-nowrap">
          {translations?.next || "Next"}
        </span>
        <ChevronIcon direction="right" color="currentColor" />
      </button>
    </div>
  );
};
