import { X } from "lucide-react";
import React from "react";
import ReactDOM from "react-dom";

type VariantError = {
  title: string;
  message: string;
  addedNumber?: number | string;
};

type ErrorItem = {
  productName?: string;
  message?: React.ReactNode;
  addedNumber?: number | string;
  variants?: VariantError[];
};

export type OrderError = {
  id: string;
  type: string;
  label: string;
  color?: "red" | "orange" | "gray";
  items: ErrorItem[];
};

type Props = {
  errors: OrderError[];
  onClose: () => void;
};

const OrderInvalidModal: React.FC<Props> = ({ errors, onClose }) => {
  const portalRoot =
    document.getElementById("order-invalid-modal-root") ||
    (() => {
      const el = document.createElement("div");
      el.id = "order-invalid-modal-root";
      document.body.appendChild(el);
      return el;
    })();

  const modalContent = (
    <div className="w2-fixed w2-inset-0 w2-z-[9999] w2-flex w2-items-center w2-justify-center w2-bg-black/40 w2-px-4 w2-py-6 w2-overflow-y-auto">
      <div
        className="w2-bg-white w2-rounded-[20px] w2-w-[348px] w2-relative"
        style={{
          boxShadow:
            "0px 20px 20px -8px rgba(26, 26, 26, 0.28), inset 0px 1px 0px 0px rgba(204, 204, 204, 0.5), inset 0px -1px 0px 0px rgba(0, 0, 0, 0.17), inset -1px 0px 0px 0px rgba(0, 0, 0, 0.17), inset 1px 0px 0px 0px rgba(0, 0, 0, 0.13)",
        }}
      >
        {/* Header */}
        <div
          className="w2-flex w2-items-center w2-justify-between w2-gap-2 w2-px-4 w2-py-3 w2-bg-[#F3F3F3] w2-rounded-t-[16px]"
          style={{
            borderBottom: "1px solid #E3E3E3",
          }}
        >
          <h2
            className="w2-text-[14px] w2-leading-[1.43] w2-text-[#303030] w2-text-center w2-flex-1"
            style={{ fontWeight: 650 }}
          >
            Order is not valid
          </h2>
          <button
            className="w2-p-1 w2-rounded-lg w2-text-[#4A4A4A] hover:w2-bg-gray-200/50 w2-transition-colors"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="w2-flex w2-flex-col">
          {errors.map((err, index) => {
            const isSingleSimpleError =
              err.items.length === 1 &&
              !err.items[0].productName &&
              !err.items[0].variants;

            return (
              <div
                key={err.id}
                className={
                  index === 0 ? "w2-px-4 w2-pt-4 w2-pb-4" : "w2-px-4 w2-pb-4"
                }
              >
                <div
                  className="w2-text-[12px] w2-leading-[1.33]"
                  style={{ fontWeight: 450 }}
                >
                  <p
                    className="w2-mb-1 w2-text-[#8E1F0B]"
                    style={{ fontWeight: 450 }}
                  >
                    {err.label}
                  </p>

                  {isSingleSimpleError ? (
                    // Single message, no list
                    <div>{err.items[0].message}</div>
                  ) : (
                    // Complex error (multiple items or variants)
                    <ul className="w2-list-disc w2-pl-5 w2-space-y-1">
                      {err.items.map((item, i) => (
                        <li key={i}>
                          {item.variants && item.variants.length > 0 ? (
                            <>
                              {item.productName && (
                                <div style={{ fontWeight: "bold" }}>
                                  {item.productName}:
                                </div>
                              )}
                              <ul className="w2-list-disc w2-pl-5 w2-mt-1">
                                {item.variants.map((v, j) => (
                                  <li key={j}>
                                    <strong>{v.title}</strong> — {v.message}
                                    {v.addedNumber !== undefined && (
                                      <> (You've added {v.addedNumber})</>
                                    )}
                                  </li>
                                ))}
                              </ul>
                            </>
                          ) : (
                            <span>
                              {item.productName && `${item.productName} — `}
                              {item.message}
                              {item.addedNumber !== undefined && (
                                <> (You've added {item.addedNumber})</>
                              )}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  return ReactDOM.createPortal(modalContent, portalRoot);
};

export default OrderInvalidModal;
