import { useEffect, useState } from "react";
import { XSmallIcon } from "./XSmallIcon";
import { AlertCircleIcon } from "./AlertCircleIcon";

const Toast = ({ message, type = "info", onClose, duration = 3000 }) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(true); // Kích hoạt hiệu ứng xuất hiện
    const timer = setTimeout(() => {
      setVisible(false); // Kích hoạt hiệu ứng biến mất
      setTimeout(onClose, duration / 2); // Đợi hiệu ứng chạy xong rồi gọi onClose
    }, duration);

    return () => clearTimeout(timer);
  }, [onClose, duration]);

  const typeStyles = {
    success:
      "sb2b__tw-bg-green-500 sb2b__tw-text-white sb2b__tw-border-green-700",
    error:
      "sb2b__tw-bg-[#c70a24] sb2b__tw-text-white sb2b__tw-border-[#c70a24]",
    info: "sb2b__tw-bg-blue-500 sb2b__tw-text-white sb2b__tw-border-blue-700",
  };

  return (
    <div
      id="sb2b-snackbar"
      className={`!sb2b__tw-rounded-[8px] !sb2b__tw-px-[12px] !sb2b__tw-py-[8px] !sb2b__tw-text-[14px] !sb2b__tw-gap-[8px] !sb2b__tw-z-10 !sb2b__tw-bottom-[15px] !sb2b__tw-mix-blend-luminosity
        ${visible ? "show" : ""}
        ${typeStyles[type]}`}
      style={{
        transition: "transform opacity 0.4s ease-in-out",
        transform: visible ? "translateY(0)" : "translateY(200%)",
        opacity: visible ? 1 : 0,
        boxShadow:
          "0.0625rem 0rem 0rem 0rem rgba(0, 0, 0, 0.13) inset, -0.0625rem 0rem 0rem 0rem rgba(0, 0, 0, 0.13) inset, 0rem -0.0625rem 0rem 0rem rgba(0, 0, 0, 0.17) inset, 0rem 0.0625rem 0rem 0rem rgba(204, 204, 204, 0.5) inset",
      }}
      // className={`sb2b__tw-relative sb2b__tw-flex sb2b__tw-gap-2 sb2b__tw-items-center sb2b__tw-justify-between
      //   sb2b__tw-px-4 sb2b__tw-py-2 sb2b__tw-rounded-xl sb2b__tw-shadow-lg sb2b__tw-border
      //   ${visible ? "show" : null}
      //   ${typeStyles[type]}`}
    >
      {typeStyles.error && (
        <span className="sb2b__tw-h-[20px] sb2b__tw-w-[20px]">
          <AlertCircleIcon />
        </span>
      )}

      <span className="sb2b__tw-flex-1 sb2b__tw-whitespace-nowrap sb2b__tw-overflow-hidden sb2b__tw-text-ellipsis">
        {message}
      </span>

      <span
        className="sb2b__tw-h-[20px] sb2b__tw-w-[20px] sb2b__tw-cursor-pointer hover:sb2b__tw-text-[#e3e3e3]"
        onClick={onClose}
      >
        <XSmallIcon />
      </span>
    </div>
  );
};

export default Toast;
