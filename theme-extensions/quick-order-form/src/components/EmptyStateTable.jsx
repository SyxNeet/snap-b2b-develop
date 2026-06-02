import { EmptyStateIcon } from "./EmptyStateIcon";

const EmptyStateTable = ({ translations }) => {
  return (
    <div className="sb2b__tw-flex sb2b__tw-flex-col sb2b__tw-w-full sb2b__tw-justify-center sb2b__tw-items-center sb2b__tw-bg-[#ffffff] p-[20px] sb2b__tw-rounded-[8px] sb2b__tw-shadow-md sb2b__tw-p-[40px]">
      {/* <div className="sb2b__tw-inline-flex">
        <EmptyStateIcon />
      </div> */}

      <div className="sb2b__tw-flex sb2b__tw-flex-col sb2b__tw-text-center sb2b__tw-text-balance sb2b__tw-gap-[12px]">
        <p className="sb2b__tw-text-[18px] sb2b__tw-font-medium sb2b__tw-leading-[22px]">
          {translations?.noResultsTitle || 'No results available'}
        </p>

        <p className="sb2b__tw-text-[16px] sb2b__tw-font-normal sb2b__tw-leading-[20px]">
          {translations?.noResultsSubtitle || 'No results match your search criteria'}
        </p>
      </div>
    </div>
  );
};

export default EmptyStateTable;
