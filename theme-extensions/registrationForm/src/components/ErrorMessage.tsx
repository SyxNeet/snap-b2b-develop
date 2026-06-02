import React from "react";
import type { AssetUrls } from "../types";

interface ErrorMessageProps {
  message: string;
  assetUrls?: AssetUrls;
}

const ErrorMessage: React.FC<ErrorMessageProps> = ({ message, assetUrls }) => {
  return (
    <div className="sb2b__form--submission-error d-flex f-nowrap alt-center">
      <img
        className="d-flex sb2b__error-icon"
        src={assetUrls?.errorIcon || "/assets/error-icon.svg"}
        width="20px"
        height="20px"
        alt="Error icon"
      />

      <h3 style={{ color: "#8E1F0B", fontSize: "16px", fontWeight: "400" }}>{message}</h3>
    </div>
  );
};

export default ErrorMessage;


