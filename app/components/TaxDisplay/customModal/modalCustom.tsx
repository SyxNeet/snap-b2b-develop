// src/Modal.js
import { XIcon } from "@shopify/polaris-icons";
import "./modal.css";
import { Button, Icon } from "@shopify/polaris";

const variants = {
  medium: {
    width: "600px",
    maxHeightContent: "500px",
  },
  lag: {
    width: "444px",
    maxHeightContent: "80vh",
  },
};
export type propsModal = {
  title: string;
  isOpen: boolean;
  onClose: () => void;
  button1?: {
    title: string;
    onClick: () => void;
    disable?: boolean;
    isLoading?: boolean;
  };
  button2?: {
    title: string;
    onClick: () => void;
    disable?: boolean;
    isLoading?: boolean;
  };
  children: React.ReactNode;
  variant?: variantModalType;
  width?: number;
  height?: number;
  needMaxHeight?: boolean;
  closeWhenClickOutside?: boolean;
  lowerZIndex?: boolean;
};
export type variantModalType = "medium" | "lag";
const WizzDev4Modal = ({
  isOpen,
  onClose,
  button1,
  button2,
  children,
  title,
  variant = "medium",
  width,
  needMaxHeight = true,
  closeWhenClickOutside = false,
  lowerZIndex = false,
}: propsModal) => {
  if (!isOpen) return null;

  return (
    <div
      className={`wi-dev4-modal ${lowerZIndex ? "wi-dev4-modal--lower" : ""}`}
      onClick={(e) => {
        const modalBox = document.getElementById("wi4-modal-box");
        if (!modalBox?.contains(e.target as Node)) {
          if (closeWhenClickOutside) onClose();
        }
      }}
    >
      <div className="w-full h-full overflow-auto bg-black/40 flex justify-center items-center">
        <div
          id="wi4-modal-box"
          className="wi-dev4-modal-box"
          style={
            width ? { width: `${width}px` } : { width: variants[variant].width }
          }
        >
          {/* head  */}
          <div
            style={{
              height: "52px",
              padding: "12px 12px 12px 16px",
              display: "flex",
              borderRadius: "16px 16px 0px 0px",
              gap: "8px",
              alignItems: "center",
              justifyContent: "space-between",
              background: "#F3F3F3",
              borderBottom: "1px solid #E3E3E3",
              flexShrink: 0,
            }}
          >
            <p
              style={{
                color: " #303030",
                fontSize: "14px",
                fontWeight: "650",
                lineHeight: "20px",
              }}
            >
              {title}
            </p>
            <div
              onClick={() => onClose()}
              style={{
                padding: "4px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
              }}
            >
              <Icon source={XIcon} />
            </div>
          </div>
          {/* end head  */}
          {/* body  */}
          <div
            id="wizz4-modal-content"
            style={{
              padding: variant === "lag" ? "16px 0 0 0" : "12px",
              maxHeight: needMaxHeight
                ? variants[variant].maxHeightContent
                : undefined,
              overflowY: needMaxHeight ? "auto" : "visible",
              // minHeight: variant === 'lag' ? variants[variant].maxHeightContent : 'auto',
            }}
          >
            {children}
          </div>
          {/* end body  */}

          {/* footer  */}
          <div
            style={{
              borderRadius: "0px 0px 16px 16px",
              borderTop: variant === "lag" ? "" : "1px solid #E3E3E3",
              background: "#FFFFFF",
              display: "flex",
              justifyContent: "flex-end",
              gap: "8px",
              alignItems: "center",
              height: "60px",
              padding: "16px",
              flexShrink: 0,
            }}
          >
            {variant === "lag" ? (
              <>
                {button2 && (
                  <Button
                    disabled={button2.disable}
                    variant={"primary"}
                    onClick={button2.onClick}
                  >
                    {button2.title}
                  </Button>
                )}
                {button1 && (
                  <Button variant={"secondary"} onClick={button1.onClick}>
                    {button1.title}
                  </Button>
                )}
              </>
            ) : (
              <>
                {button1 && (
                  <Button
                    variant={"secondary"}
                    onClick={button1.onClick}
                    loading={button1?.isLoading}
                  >
                    {button1.title}
                  </Button>
                )}
                {button2 && (
                  <Button
                    variant={"primary"}
                    onClick={button2.onClick}
                    loading={button2?.isLoading}
                  >
                    {button2.title}
                  </Button>
                )}
              </>
            )}
          </div>
          {/* end footer  */}
        </div>
      </div>
    </div>
  );
};

export default WizzDev4Modal;
