import type { CSSProperties, ReactNode } from "react";
import { formatMoney } from "../utils/money";

type MessagePreviewProps = {
  backgroundColor: string;
  textColor: string;
  textSize: number | string;
  message: string;
  icon?: ReactNode;
  borderRadius?: number | string;
  padding?: number | string;
  limitValue: string;
  limitType: string;
};

/**
 * MessagePreview replicates the admin preview UI with customizable colors, font size and optional icon.
 */
export default function MessagePreview({
  backgroundColor,
  textColor,
  textSize,
  message,
  icon,
  borderRadius = 12,
  padding = 2,
  limitValue,
  limitType,
}: MessagePreviewProps) {
  const containerStyle: CSSProperties = {
    borderRadius:
      typeof borderRadius === "number" ? `${borderRadius}px` : borderRadius,
    padding: typeof padding === "number" ? `${padding}px` : padding,
    backgroundColor,
    color: textColor,
  };

  const rowStyle: CSSProperties = {
    display: "flex",
    alignItems: "center",
    columnGap: 8,
  };

  const fontSizeValue =
    typeof textSize === "number" ? textSize : Number(textSize);

  return (
    <div style={containerStyle}>
      <div style={rowStyle}>
        {icon}
        <p style={{ fontSize: fontSizeValue, margin: "unset" }}>
          {message.replace(
            "{{limit_variant}}",
            limitType === "MIN_ORDER_AMOUNT" || limitType === "MAX_ORDER_AMOUNT"
              ? formatMoney(
                  +limitValue * (window as any).Shopify.currency.rate,
                  (window as any).sb2bOrderLimit.moneyFormat,
                )
              : limitValue,
          )}
        </p>
      </div>
    </div>
  );
}
