import { Button, Modal } from "@shopify/polaris";
import { useCallback, useState } from "react";
import { Filter } from "./FilterSpecificProduct";

export function ModalDemo() {
  const [active, setActive] = useState(true);

  const handleChange = useCallback(() => setActive(!active), [active]);

  const activator = <Button onClick={handleChange}>Open</Button>;

  return (
    <div style={{ height: "500px" }}>
      <Modal
        size="large"
        activator={activator}
        open={active}
        onClose={handleChange}
        title="Reach more shoppers with Instagram product tags"
        primaryAction={{
          content: "Add Instagram",
          onAction: handleChange,
        }}
        secondaryActions={[
          {
            content: "Learn more",
            onAction: handleChange,
          },
        ]}
      >
        <Modal.Section>
          <Filter />
        </Modal.Section>
      </Modal>
      <Filter />
    </div>
  );
}
