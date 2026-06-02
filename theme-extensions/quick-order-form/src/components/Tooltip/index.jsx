import { useRef, useState } from "react";
import ReactDOM from "react-dom";
import styles from "./Tooltip.module.css";

const Tooltip = ({ content, children, position = "top" }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [coords, setCoords] = useState({});
  const ref = useRef(null);

  const showTooltip = () => {
    const rect = ref.current.getBoundingClientRect();
    setCoords({
      top: rect.top + window.scrollY,
      left: rect.left + window.scrollX,
      width: rect.width,
      height: rect.height,
    });
    setIsVisible(true);
  };

  const hideTooltip = () => setIsVisible(false);

  const tooltipElement = isVisible ? (
    <div
      className={`${styles.tooltip} ${styles[position]}`}
      style={{
        top:
          position === "top"
            ? coords.top - 8
            : position === "bottom"
              ? coords.top + coords.height + 8
              : coords.top + coords.height / 2,
        left:
          position === "left"
            ? coords.left - 8
            : position === "right"
              ? coords.left + coords.width + 8
              : coords.left + coords.width / 2,
      }}
    >
      {content}
      <span className={`${styles.arrow} ${styles[position + "Arrow"]}`} />
    </div>
  ) : null;

  return (
    <>
      <span
        ref={ref}
        onMouseEnter={showTooltip}
        onMouseLeave={hideTooltip}
        className={styles.trigger}
      >
        {children}
      </span>
      {ReactDOM.createPortal(
        tooltipElement,
        document.body, // render ra ngoài cùng để tránh bị che
      )}
    </>
  );
};

export default Tooltip;
