import SuccessIcon from "./icon/SuccessIcon";
import { getTranslatedText } from "../utils/translation";

const NetTermSuccess = ({
  orderNumber,
  dueDate,
}: {
  orderNumber?: string;
  dueDate?: string;
}) => {
  return (
    <div className="sb2b__netterm-success-step w2-flex w2-flex-col w2-items-center w2-gap-[32px] w2-p-[32px] w2-text-center">
      <div className="sb2b__netterm-success-heading w2-flex w2-flex-col w2-items-center w2-gap-[4px]">
        <span className="sb2b__netterm-success-icon w2-flex w2-items-center w2-justify-center w2-p-[8px] w2-bg-[#10b981] text-[#ffffff] w2-rounded-full">
          <SuccessIcon className="sb2b__netterm-success-svg w2-flex !w2-w-[32px] !w2-h-[32px] w2-text-[#ffffff]" />
        </span>

        <span className="sb2b__netterm-success-title w2-text-[24px] w2-font-[550] w2-text-[#303030]">
          {getTranslatedText('confirmationHeading', 'Thank you for your order!')}
        </span>
      </div>

      {/* Order Details */}
      <div className="sb2b__netterm-order-details w2-flex w2-flex-col w2-gap-[32px]">
        {orderNumber && (
          <span className="sb2b__netterm-order-label w2-text-[18px] w2-font-[550] w2-text-[#303030]">
            {getTranslatedText('orderNumberLabel', 'Order {number}').replace('{number}', orderNumber || '')}
          </span>
        )}

        <div className="sb2b__netterm-order-details-content w2-flex w2-flex-col w2-gap-[4px]">
          <span className="sb2b__netterm-info-text w2-text-[16px] w2-text-[#303030] w2-leading-[20px]">
            {getTranslatedText('confirmationMessage', 'We have received your order and will begin preparing it for shipment. Payment for your order is due on {date}').replaceAll('{date}', dueDate || '')}.
          </span>

        </div>
      </div>
    </div>
  );
};

export default NetTermSuccess;
