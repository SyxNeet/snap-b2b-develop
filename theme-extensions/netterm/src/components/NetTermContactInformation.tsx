import React from "react";
import { getTranslatedText } from "../utils/translation";

interface NetTermContactInformationProps {
  dueDate: string;
  email: string;
  name: string;
}

const NetTermContactInformation: React.FC<NetTermContactInformationProps> = ({
  name,
  dueDate,
  email,
}) => {
  const contactInfoText = getTranslatedText('contactInformation', 'Contact information');
  const paymentDueText = getTranslatedText('paymentDueOn', 'Your payment is due on {date}')

  return (
    <div className="sb2b__netterm-contact-info w2-flex w2-flex-col w2-gap-[2px]">
      <p className="sb2b__netterm-contact-title w2-text-[15px] w2-font-[550] w2-text-[#303030]">
        {contactInfoText}
      </p>
      <p className="sb2b__netterm-contact-details w2-text-[14px] w2-font-[450] w2-text-[#616161]">
        {name} ({email})
      </p>
      <p className="sb2b__netterm-due-date w2-text-[14px] w2-font-[450] w2-text-[#616161]">
        {paymentDueText.replaceAll('{date}', dueDate || "")}.
      </p>
    </div>
  );
};

export default NetTermContactInformation;
