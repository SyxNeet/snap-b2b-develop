import { MinusIcon } from "./MinusIcon";
import { PlusIcon } from "./PlusIcon";

const SelectQuantity = ({
  quantity,
  onChangeQuantity,
  onIncrease,
  onDecrease,
  onBlur,
  disabled = false,
  maxQuantity = Infinity,
}) => {
  const hasMaxQuantity = Number.isFinite(maxQuantity) && maxQuantity > 0;
  return (
    <div>
      <div
        className={`sb2b__block-quantity sb2b__tw-flex sb2b__tw-items-center sb2b__tw-justify-between sb2b__tw-gap-[8px] sb2b__tw-border sb2b__tw-border-solid sb2b__tw-border-[#C2C2C2] sb2b__tw-w-full sb2b__tw-max-w-[188px] ${disabled && "sb2b__tw-opacity-[0.3] sb2b__tw-cursor-not-allowed"}`}
      >
        <button
          className={`sb2b__tw-p-[12px] sb2b__tw-inline-flex sb2b__tw-border-none sb2b__tw-outline-none sb2b__tw-bg-transparent sb2b__tw-text-[#4A4A4A] hover:sb2b__tw-text-[#004299] sb2b__tw-cursor-pointer disabled:sb2b__tw-cursor-not-allowed disabled:sb2b__tw-text-[#C2C2C2]`}
          type="button"
          onClick={onDecrease}
          disabled={disabled}
        >
          <MinusIcon />
        </button>
        <input
          className={`sb2b__input-quantity sb2b--text sb2b__tw-inline-flex !sb2b__tw-min-w-[40px] !sb2b__tw-max-w-[70px] sb2b__tw-text-center disabled:sb2b__tw-cursor-not-allowed`}
          type="number"
          min={1}
          max={hasMaxQuantity ? maxQuantity : undefined}
          value={quantity}
          onChange={onChangeQuantity}
          onBlur={onBlur}
          disabled={disabled}
        />
        <button
          className={`sb2b__tw-p-[12px] sb2b__tw-inline-flex sb2b__tw-border-none sb2b__tw-outline-none sb2b__tw-bg-transparent sb2b__tw-text-[#4A4A4A] hover:sb2b__tw-text-[#004299] sb2b__tw-cursor-pointer disabled:sb2b__tw-cursor-not-allowed disabled:sb2b__tw-text-[#C2C2C2]`}
          type="button"
          onClick={onIncrease}
          disabled={disabled || (hasMaxQuantity && quantity >= maxQuantity)}
        >
          <PlusIcon />
        </button>
      </div>
    </div>
  );
};

export default SelectQuantity;
