import {
  BlockStack,
  Box,
  DropZone,
  InlineStack,
  Spinner,
  Thumbnail
} from "@shopify/polaris";
import { NoteIcon } from "@shopify/polaris-icons";
import { useShopifyDropzone } from "~/hooks/use-shopify-dropzone";

interface Props {
  id: string;
  imageUrl?: string;
  onUploadToShopifySuccess?: (previewUrl: string) => void;
  onRemoveLogo?: () => void;
}

const DropZoneFileUpload = (props: Props) => {
  const {
    state: { isUploadingToShopify },
    handleOnDrop,
  } = useShopifyDropzone({
    onUploadSuccess: props.onUploadToShopifySuccess,
  });

  const fileUpload = !props.imageUrl && !isUploadingToShopify && (
    <DropZone.FileUpload actionHint="Accepts .svg, .jpg, and .png" />
  );

  const uploadedFiles = props.imageUrl && (
    <Box padding="600">
      <BlockStack gap="200">
        <InlineStack align="center">
          <Thumbnail
            size="small"
            alt={"Image upload"}
            source={props.imageUrl ? props.imageUrl : NoteIcon}
            transparent={true}
          />
        </InlineStack>
        <button
          className="text-red-700 hover:underline"
          onClick={(e) => {
            e.stopPropagation();

            props.onRemoveLogo && props.onRemoveLogo();
          }}
        >
          Remove
        </button>
      </BlockStack>
    </Box>
  );

  return (
    <DropZone
      accept={"image/*"}
      onDrop={handleOnDrop}
      variableHeight
      id={props.id}
      allowMultiple={false}
    >
      <div className="min-h-[116px] flex justify-center items-center">
        {isUploadingToShopify ? (
          <Spinner accessibilityLabel="Spinner example" size="small" />
        ) : (
          uploadedFiles
        )}
        {fileUpload}
      </div>
    </DropZone>
  );
};

export default DropZoneFileUpload;
