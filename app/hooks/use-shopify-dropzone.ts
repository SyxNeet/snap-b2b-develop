import { useState } from "react";

interface Props {
  onUploadSuccess?: (previewUrl: string) => void;
}

const gql = String.raw;

const QUERY_FILE_STATUS_POLL = gql`
  query FileStatusPoll($ids: [ID!]!) {
    nodes(ids: $ids) {
      __typename
      ... on Node {
        id
        __typename
      }
      ... on File {
        alt
        fileStatus
        fileErrors {
          code
          __typename
        }
        __typename
      }
      ... on GenericFile {
        id
        createdAt
        originalFileSize
        url
        __typename
      }
      ... on MediaImage {
        id
        createdAt
        image {
          id
          thumbnail: url(transform: { maxWidth: 150 })
          preview: url(transform: { maxWidth: 430 })
          original: url
          width
          height
          __typename
        }
        __typename
      }
      ...VideoFragment
      ...ExternalVideoFragment
      ...Model3dFragment
    }
  }

  fragment VideoFragment on Video {
    id
    createdAt
    alt
    duration
    originalSource {
      url
      width
      height
      format
      mimeType
      __typename
    }
    sources {
      url
      width
      height
      format
      mimeType
      __typename
    }
    ...FilePreviewFragment
    __typename
  }

  fragment FilePreviewFragment on File {
    preview {
      status
      image {
        id
        width
        height
        url
        transformedSrc: url(transform: { maxWidth: 200, maxHeight: 200 })
        __typename
      }
      __typename
    }
    __typename
  }

  fragment ExternalVideoFragment on ExternalVideo {
    id
    createdAt
    alt
    originUrl
    ...FilePreviewFragment
    __typename
  }

  fragment Model3dFragment on Model3d {
    id
    createdAt
    alt
    fileStatus
    sources {
      format
      url
      filesize
      __typename
    }
    originalSource {
      url
      format
      mimeType
      filesize
      __typename
    }
    ...FilePreviewFragment
    __typename
  }
`;

export const useShopifyDropzone = (props: Props) => {
  const [state, setState] = useState({
    isUploadingToShopify: false,
    files: [] as File[],
  });

  const handleOnDrop = async (
    files: File[],
    acceptedFiles: File[],
    rejectedFiles: File[],
  ) => {
    if (acceptedFiles.length > 0) {
      setState((prev) => ({
        ...prev,
        isUploadingToShopify: true,
        files: acceptedFiles,
      }));

      const file = acceptedFiles[0];
      const formData = new FormData();
      formData.append("file", file);

      const fileUploadResponse = await fetch("/api/admin/file-upload-shopify", {
        method: "POST",
        body: formData,
      });

      if (!fileUploadResponse.ok) {
        console.error("Failed to upload file");
      }

      const fileUploadResult = await fileUploadResponse.json();

      while (true) {
        const fileStatusPoll = await fetch("/api/admin/graphql-v2", {
          method: "POST",
          body: JSON.stringify({
            query: QUERY_FILE_STATUS_POLL,
            variables: {
              ids: [fileUploadResult.data?.fileCreate?.files?.[0]?.id],
            },
          }),
        }).then((res) => res.json());

        if (
          fileStatusPoll.success &&
          fileStatusPoll.data?.data?.nodes?.length > 0 &&
          fileStatusPoll.data?.data?.nodes?.[0]?.fileStatus === "PROCESSING"
        ) {
          await wait(2000);
        } else {
          props.onUploadSuccess &&
            props.onUploadSuccess(
              fileStatusPoll.data?.data?.nodes?.[0]?.image?.original as string,
            );

          setState((prev) => ({
            ...prev,
            isUploadingToShopify: false,
          }));
          break;
        }
      }
    }
  };

  return {
    state,
    handleOnDrop,
  };
};

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
