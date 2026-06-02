import { useEffect, useRef } from "react";
import ReactDOM from "react-dom";
import { CloseIcon } from "./CloseIcon";

/**
 * A lightweight modal to display order limit validation details.
 * - Reuses existing modal overlay/content styles for consistency with QOF modals
 * - Supports nested bullet lists for variant-level messages
 */
export default function OrderLimitModal({
  isOpen,
  onClose,
  title = "Order is not valid",
  sections = [],
}) {
  const modalRef = useRef(null);

  // Close when clicking outside the modal content
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (modalRef.current && !modalRef.current.contains(event.target)) {
        onClose?.();
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.body.style.overflow = "hidden";
    } else {
      document.removeEventListener("mousedown", handleClickOutside);
      document.body.style.overflow = "auto";
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.body.style.overflow = "auto";
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const renderItems = (items, depth = 0, isBulletList = true) => {
    if (!Array.isArray(items) || items.length === 0) return null;
    return isBulletList ? (
      <ul
        className={`sb2b__tw-list-disc ${
          depth > 0 ? "sb2b__tw-pl-[18px]" : "sb2b__tw-pl-[20px]"
        } sb2b__tw-m-0 sb2b__tw-space-y-[6px]`}
      >
        {items.map((item, idx) => (
          <li
            key={`${depth}-${idx}`}
            className="sb2b--text sb2b__tw-text-[12px]"
          >
            <div dangerouslySetInnerHTML={{ __html: item?.text }} />
            {item?.subBullets && renderItems(item.subBullets, depth + 1)}
          </li>
        ))}
      </ul>
    ) : (
      items.map((item, idx) => (
        <div
          className="sb2b--text sb2b__tw-text-[12px]"
          key={`${depth}-${idx}`}
          dangerouslySetInnerHTML={{ __html: item?.text }}
        />
      ))
    );
  };

  return ReactDOM.createPortal(
    <div
      className={`sb2b__quick-order-form-product-variant-modal-overlay sb2b__quick-order-form-font-family ${isOpen ? "sb2b__quick-order-form-product-variant-show-modal" : ""}`}
    >
      <div
        className="sb2b__quick-order-form-product-variant-modal-content sb2b__tw-overflow-hidden"
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sb2b-order-limit-modal-title"
        style={{ width: "348px", padding: "0", borderRadius: "20px" }}
      >
        <div className="sb2b__tw-flex sb2b__tw-flex-col">
          {/* Header with background color and close button */}
          <div className="sb2b__tw-bg-[#F3F3F3] sb2b__tw-px-[16px] sb2b__tw-py-[12px] sb2b__tw-flex sb2b__tw-items-center sb2b__tw-justify-between sb2b__tw-relative">
            <div className="sb2b__tw-flex-1 sb2b__tw-text-center">
              <h3
                id="sb2b-order-limit-modal-title"
                className="sb2b--heading sb2b__tw-m-0 sb2b__tw-text-[14px] sb2b__tw-font-[650] sb2b__tw-leading-[20px]"
              >
                {title}
              </h3>
            </div>
            <button
              className="sb2b__tw-absolute sb2b__tw-right-[16px] sb2b__tw-top-[50%] sb2b__tw-translate-y-[-50%] sb2b__tw-bg-transparent sb2b__tw-border-none sb2b__tw-cursor-pointer sb2b__tw-p-0 sb2b__tw-flex sb2b__tw-items-center sb2b__tw-justify-center"
              onClick={() => onClose?.()}
              aria-label="Close"
            >
              <span className="sb2b__tw-flex">
                <CloseIcon />
              </span>
            </button>
          </div>

          {/* Content area */}
          <div className="sb2b__tw-px-[16px] sb2b__tw-py-[16px]">
            <div className="sb2b__tw-max-h-[65dvh] sb2b__tw-overflow-y-auto sb2b__tw-space-y-[18px]">
              {sections.length > 0 &&
                sections.map((section, index) => (
                  <div key={index}>
                    {section?.heading && (
                      <div className="sb2b--text sb2b__tw-text-[12px] sb2b__tw-font-[600] sb2b__tw-text-[#8E1F0B] sb2b__tw-p-0">
                        {section.heading}
                      </div>
                    )}
                    {renderItems(
                      section?.bullets || [],
                      0,
                      section?.isBulletList,
                    )}
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
