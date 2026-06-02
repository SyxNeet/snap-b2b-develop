import { useState } from "react";
import OrderLimitModal from "../components/OrderLimitModal";

/**
 * Hook to display the OrderLimitModal on demand with dynamic content.
 * Usage:
 * const { showOrderLimitModal, hideOrderLimitModal, OrderLimitModalRenderer } = useOrderLimitModal();
 * showOrderLimitModal({ title, sections });
 * return (
 *   <>
 *     ...
 *     <OrderLimitModalRenderer />
 *   </>
 * );
 */
export function useOrderLimitModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState("Order is not valid");
  const [modalSections, setModalSections] = useState([]);

  function showOrderLimitModal({ title, sections } = {}) {
    if (title) setModalTitle(title);
    if (Array.isArray(sections) && sections.length > 0)
      setModalSections(sections);

    setIsOpen(true);
  }

  function hideOrderLimitModal() {
    setIsOpen(false);
  }

  function OrderLimitModalRenderer() {
    return (
      <OrderLimitModal
        isOpen={isOpen}
        onClose={hideOrderLimitModal}
        title={modalTitle}
        sections={modalSections}
      />
    );
  }

  return { showOrderLimitModal, hideOrderLimitModal, OrderLimitModalRenderer };
}
