import { SaveBar } from "@shopify/app-bridge-react";
import { Card, EmptyState } from "@shopify/polaris";

export const EmptyUnitPrice = ({
  handleAddProduct,
  isDirty,
  handleSubmit,
  handleDiscard,
  onSubmit,
}: {
  handleAddProduct: () => void;
  isDirty: boolean;
  handleSubmit: (data: any) => void;
  handleDiscard: () => void;
  onSubmit: (data: any) => void;
}) => {
  return (
    <>
      <>
        <SaveBar open={isDirty} id="my-save-bar">
          <button variant="primary" onClick={handleSubmit(onSubmit)}>
            Save
          </button>
          <button onClick={handleDiscard}>Discard</button>
        </SaveBar>
      </>
      <Card>
        <EmptyState
          heading="No products added"
          action={{
            content: "Add product",
            onAction: handleAddProduct,
          }}
          image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
        >
          <p>Add your product(s) to start creating unit price</p>
        </EmptyState>
      </Card>
    </>
  );
};
