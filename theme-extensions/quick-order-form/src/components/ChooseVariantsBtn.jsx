const ChooseVariantsBtn = ({ onClick, disabled, chooseVariant, configChooseVariantBtn }) => {
  return (
    <button
      className={`sb2b__btn-choose-variant sb2b--sub-heading sb2b__tw-flex sb2b__tw-justify-center sb2b__tw-items-center sb2b__tw-w-full sb2b__tw-max-w-[188px] hover:sb2b__tw-contrast-[0.9] disabled:sb2b__tw-cursor-not-allowed disabled:sb2b__tw-opacity-50 active:sb2b__tw-scale-[0.95] active:sb2b__tw-shadow-inner`}
      style={{
        backgroundColor: configChooseVariantBtn.buttonColor,
        color: configChooseVariantBtn.textColor,
        borderRadius: configChooseVariantBtn.buttonRadius,
      }}
      onClick={onClick}
      disabled={disabled}
    >
      {chooseVariant}
    </button>
  );
};

export default ChooseVariantsBtn;
