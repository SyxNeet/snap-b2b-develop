import { ChevronIcon } from "./ChevronIcon";
import { EditIcon } from "./EditIcon";

const EditSelectedVariantBtn = ({
  totalVariants,
  onEditVariants,
  getTranslatedText,
  isInline,
  isExpanded,
}) => {
  return (
    <div className="sb2b__tw-flex sb2b__tw-items-center sb2b__tw-justify-center sb2b__tw-gap-[10px] sb2b__tw-w-full sb2b__tw-max-w-[188px] sb2b__tw-cursor-pointer" onClick={onEditVariants}>
      
      <p
        className="sb2b--text sb2b__tw-text-nowrap"
     >
        {getTranslatedText(
          "variantsSelected",
          "{count} variant(s) selected",
        )
          .replaceAll("{count}", totalVariants)
          .replaceAll("{Count}", totalVariants)}
      </p>
      <button
        className={`sb2b__tw-p-[8px] sb2b__tw-inline-flex sb2b__tw-border-none sb2b__tw-bg-transparent sb2b__tw-outline-none hover:sb2b__tw-bg-[#e3e3e3] sb2b__tw-rounded-[8px] active:sb2b__tw-shadow-inner`}
        onClick={onEditVariants}
      >
        {isInline ? (
          isExpanded ? (
            <ChevronIcon direction="up" color="#4A4A4A" />
          ) : (
            <ChevronIcon direction="down" color="#4A4A4A" />
          )
        ) : (
          <EditIcon />
        )}
      </button>
    </div>
  );
};

export default EditSelectedVariantBtn;