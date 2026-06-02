import React from "react";
import type { AssetUrls } from "../types";

interface SuccessMessageProps {
  message: string;
  assetUrls?: AssetUrls;
  enableCopyright?: boolean;
}

const SuccessMessage: React.FC<SuccessMessageProps> = ({ message, assetUrls, enableCopyright }) => {
  return (
    <div className="d-flex float-clear-both" id="snap-b2b-registration-form">
      <div className="sb2b__form--body d-flex f-direction-col jc-center alt-center">
        <div className="sb2b__form--container sb2b__form--submission-success d-flex f-direction-col alt-center">
          <div className="sb2b__form--submission-success-icon d-flex">
            <img
              className="w-100 h-100 object-cover object-center"
              src={assetUrls?.submissionSuccessIcon || "/assets/submission-succcess.svg"}
              alt="Submission success"
              width="204px"
              height="200px"
              loading="lazy"
            />
          </div>

          <h3 className="sb2b__form-submission-success-heading t-align-center">{message}</h3>

          {enableCopyright && (
            <a
              className="sb2b__copyright d-block t-align-center"
              href="https://wizzcommerce.io/"
              target="_blank"
              rel="noopener noreferrer"
            >
              © WizzCommerce
            </a>
          )}
        </div>
      </div>
    </div>
  );
};

export default SuccessMessage;


