import Toast from "@/components/Toast";
import { createContext, useContext, useState } from "react";

const ToastContext = createContext();

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const showToast = (
    message,
    type = "info",
    position = "top-right",
    duration = 3000,
  ) => {
    const id = Date.now();
    // setToasts([...toasts, { id, message, type, position }]);
    setToasts([{ id, message, type, position, duration }]);

    // setTimeout(() => {
    //   setToasts((toasts) => toasts.filter((toast) => toast.id !== id));
    // }, duration);
  };

  // Define position styles
  const positionClasses = {
    "top-left": "sb2b__tw-top-5 sb2b__tw-left-5",
    "top-right": "sb2b__tw-top-5 sb2b__tw-right-5",
    "bottom-left": "sb2b__tw-bottom-5 sb2b__tw-left-5",
    "bottom-right": "sb2b__tw-bottom-5 sb2b__tw-right-5",
    "top-center":
      "sb2b__tw-top-5 sb2b__tw-left-1/2 sb2b__tw-transform sb2b__tw--translate-x-1/2",
    "bottom-center":
      "sb2b__tw-bottom-5 sb2b__tw-left-1/2 sb2b__tw-transform sb2b__tw--translate-x-1/2",
  };

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      {/* Render toasts dynamically by their individual positions */}
      {Object.keys(positionClasses).map((pos) => (
        <div
          key={pos}
          className={`sb2b__tw-fixed ${positionClasses[pos]} sb2b__tw-space-y-2`}
          style={{
            maxHeight: "250px",
          }}
        >
          {toasts
            .filter((toast) => toast.position === pos)
            .map(({ id, message, type, duration }) => (
              <Toast
                key={id}
                message={message}
                type={type}
                onClose={() => setToasts(toasts.filter((t) => t.id !== id))}
                duration={duration}
              />
            ))}
        </div>
      ))}
    </ToastContext.Provider>
  );
};

export const useToast = () => useContext(ToastContext);
