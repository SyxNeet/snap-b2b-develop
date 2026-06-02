import React from "react";
import { getTranslatedText } from "../utils/translation";

interface NetTermSubmitButtonProps {
  currentStep: number;
  isSubmitting: boolean;
  isContinueLoading: boolean;
  isShippingMethodLoading: boolean;
  onContinue: () => void;
  onBack: () => void;
  onSubmit: () => void;
}

const NetTermSubmitButton: React.FC<NetTermSubmitButtonProps> = ({
  currentStep,
  isSubmitting,
  isContinueLoading,
  isShippingMethodLoading,
  onContinue,
  onBack,
  onSubmit,
}) => {
  if (currentStep === 1) {
    return (
      <div className="sb2b__netterm-continue-button-container w2-flex w2-justify-end">
        <button
          type="button"
          onClick={onContinue}
          disabled={isSubmitting || isContinueLoading}
          className="sb2b__netterm-continue-btn w2-px-[12px] w2-py-[8px] w2-bg-[#303030] w2-text-[#fff] w2-rounded-[8px] w2-font-[550] w2-text-[14px] hover:w2-bg-[#1f1f1f] w2-transition-all w2-duration-[200ms] disabled:w2-opacity-50 disabled:w2-cursor-not-allowed w2-shadow-sm hover:w2-shadow-md focus:w2-scale-[.98]"
        >
          {isContinueLoading
            ? getTranslatedText('loading', '...')
            : getTranslatedText('continue', 'Continue')}
        </button>
      </div>
    );
  }

  return (
    <div className="sb2b__netterm-submit-buttons-container w2-flex w2-justify-end w2-gap-[16px]">
      <button
        type="button"
        onClick={onBack}
        disabled={isSubmitting || isShippingMethodLoading}
        className="sb2b__netterm-back-btn w2-px-[12px] w2-py-[8px] w2-border w2-border-[#d1d5db] w2-text-[#303030] w2-rounded-[8px] w2-font-[550] w2-text-[14px] hover:w2-bg-[#f9fafb] w2-transition-all w2-duration-[200ms] disabled:w2-opacity-50 disabled:w2-cursor-not-allowed w2-shadow-sm focus:w2-scale-[.98]"
      >
        {getTranslatedText('back', 'Back')}
      </button>

      <button
        type="button"
        onClick={onSubmit}
        disabled={isSubmitting || isShippingMethodLoading}
        className="sb2b__netterm-confirm-btn w2-px-[12px] w2-py-[8px] w2-bg-[#303030] w2-text-[#fff] w2-rounded-[8px] w2-font-[550] w2-text-[14px] hover:w2-bg-[#1f1f1f] w2-transition-all w2-duration-[200ms] disabled:w2-opacity-50 disabled:w2-cursor-not-allowed w2-shadow-sm hover:w2-shadow-md focus:w2-scale-[.98]"
      >
        {isSubmitting
          ? getTranslatedText('submitting', '...')
          : isShippingMethodLoading
            ? getTranslatedText('calculating', '...')
            : getTranslatedText('confirm', 'Confirm')}
      </button>
    </div>
  );
};

export default NetTermSubmitButton;
