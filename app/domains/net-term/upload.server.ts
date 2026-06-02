import type { StorefrontApiContext } from "@shopify/shopify-app-remix/server";
import axios from "axios";
import FormData from "form-data";

export const handleUploadStaged = async (
  file: any,
  admin: any,
  fileId: string,
) => {
  const stagedUploadsQuery = `mutation stagedUploadsCreate($input: [StagedUploadInput!]!) {
        stagedUploadsCreate(input: $input) {
          stagedTargets {
            resourceUrl
            url
            parameters {
              name
              value
            }
          }
          userErrors {
            field
            message
          }
        }
      }`;

  // Variables
  const stagedUploadsVariables = {
    input: {
      filename: "snap-cart-drawer-preview.jpg",
      httpMethod: "POST",
      mimeType: "image/jpg",
      resource: "FILE", // Important to set this as FILE and not IMAGE. Or else when you try and create the file via Shopify's api there will be an error.
    },
  };

  // Result
  const stagedUploadsQueryResult = await admin.graphql(stagedUploadsQuery, {
    variables: stagedUploadsVariables,
  });
  const data = await stagedUploadsQueryResult.json();

  const target = data.data.stagedUploadsCreate.stagedTargets[0];
  const params = target.parameters; // Parameters contain all the sensitive info we'll need to interact with the aws bucket.
  const url = target.url; // This is the url you'll use to post data to aws. It's a generic s3 url that when combined with the params sends your data to the right place.
  const form = new FormData();

  const resourceUrl: string = target.resourceUrl; // This is the specific url that will contain your image data after you've uploaded the file to the aws staged target.
  // Add each of the params we received from Shopify to the form. this will ensure our ajax request has the proper permissions and s3 location data.
  params.forEach(({ name, value }: { name: string; value: string }) => {
    form.append(name, value);
  });

  // Add the file to the form.
  form.append("file", file, { filename: "snap-cart-drawer-preview.jpg" });

  // Post the file data to shopify's aws s3 bucket. After posting, we'll be able to use the resource url to create the file in Shopify.
  await axios.post(url, form, {
    headers: {
      ...form.getHeaders(),
    },
  });

  const createFileQuery = `mutation fileCreate($files: [FileCreateInput!]!) {
        fileCreate(files: $files) {
          files {
            id
            alt
            ... on MediaImage {
            fileStatus
              image {
                url
              }
            }
          }
          userErrors {
            field
            message
          }
        }
      }`;

  // Variables
  const createFileVariables = {
    files: {
      alt: "Preview Carts - Snap Cart Drawer",
      contentType: "IMAGE",
      originalSource: resourceUrl,
    },
  };

  const updateFileQuery = `mutation FileUpdate($input: [FileUpdateInput!]!) {
  fileUpdate(files: $input) {
    userErrors {
      code
      field
      message
    }
    files {
      id
      alt
        ... on MediaImage {
        fileStatus
          image {
            url
          }
        }
    }
  }
}`;

  // Variables
  const updateFileVariables = {
    input: {
      id: fileId,
      previewImageSource: resourceUrl,
    },
  };
  // Pass the resource url we generated above as the original source. Shopify will do the work of parsing that url and adding it to files.

  let createFileQueryResult = !fileId.includes("MediaImage")
    ? await admin.graphql(createFileQuery, { variables: createFileVariables })
    : await admin.graphql(updateFileQuery, { variables: updateFileVariables });

  const res = await createFileQueryResult.json();
  if (res.data.fileUpdate?.userErrors.length > 1) {
    createFileQueryResult = await admin.graphql(updateFileQuery, {
      variables: updateFileVariables,
    });
    const resUpdate = await createFileQueryResult.json();
    return {
      id: resUpdate.data.fileUpdate?.files[0].id,
      imgUrl: resourceUrl,
    };
  }

  const getImageUrlQuery = `
    query fileStatusPoll($ids:[ID!]!){
  nodes(ids:$ids){
    ... on MediaImage{
      id
    fileStatus
          preview{
        image{
          id
          url
        }
      }
      image{
      	url
      }
    }
  }
}`;
  const getImageUrlVariable = {
    ids:
      res?.data?.fileCreate?.files[0]?.id ||
      res?.data?.fileUpdate?.files[0]?.id,
  };
  let getImageUrlRes = await admin.graphql(getImageUrlQuery, {
    variables: getImageUrlVariable,
  });
  let getImageUrl = await getImageUrlRes.json();
  let status = getImageUrl.data.nodes[0].fileStatus;
  while (status === "PROCESSING") {
    getImageUrlRes = await admin.graphql(getImageUrlQuery, {
      variables: getImageUrlVariable,
    });
    getImageUrl = await getImageUrlRes.json();
    status = getImageUrl.data.nodes[0].fileStatus;
    if (status === "READY") break;
  }
  return {
    id: res.data.fileCreate?.files[0].id || res.data.fileUpdate?.files[0].id,
    imgUrl: getImageUrl.data.nodes[0].preview.image.url,
  };
};
export const delay = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

export const uploadFileToShopify = async (
  buffer: any,
  admin: any,
  file: File,
) => {
  console.log("=== UPLOAD FILE TO SHOPIFY START ===");
  console.log("File info:", {
    name: file.name,
    type: file.type,
    size: file.size,
    bufferLength: buffer?.length || 0,
    bufferType: typeof buffer,
  });

  try {
    console.log("1. Creating staged upload query...");
    // 1. Tạo staged upload query
    const stagedUploadsQuery = `mutation stagedUploadsCreate($input: [StagedUploadInput!]!) {
          stagedUploadsCreate(input: $input) {
              stagedTargets {
                  resourceUrl
                  url
                  parameters {
                      name
                      value
                  }
              }
              userErrors {
                  field
                  message
              }
          }
      }`;

    // Determine content type based on file type
    const getContentType = (fileType: string): string => {
      if (fileType.startsWith("image/")) return "IMAGE";
      if (fileType === "application/pdf") return "FILE";
      if (
        fileType.includes("document") ||
        fileType.includes("word") ||
        fileType.includes("excel") ||
        fileType.includes("powerpoint")
      )
        return "FILE";
      if (fileType === "text/plain" || fileType === "text/csv") return "FILE";
      return "FILE"; // Default to FILE for other types
    };

    const contentType = getContentType(file.type);
    console.log(
      "Determined content type:",
      contentType,
      "for file type:",
      file.type,
    );

    const stagedUploadsVariables = {
      input: {
        filename: file.name,
        httpMethod: "POST",
        mimeType: file.type,
        resource: "FILE",
      },
    };

    console.log("Staged upload variables:", stagedUploadsVariables);

    // 2. Gọi API để tạo staged upload
    console.log("2. Calling staged uploads create API...");
    const stagedUploadsResult = await admin.graphql(stagedUploadsQuery, {
      variables: stagedUploadsVariables,
    });

    const data = await stagedUploadsResult.json();
    console.log("Staged upload response:", JSON.stringify(data, null, 2));

    if (data.data?.stagedUploadsCreate?.userErrors?.length > 0) {
      console.error(
        "❌ Staged upload user errors:",
        data.data.stagedUploadsCreate.userErrors,
      );
      throw new Error(
        `Staged upload failed: ${data.data.stagedUploadsCreate.userErrors.map((e: any) => e.message).join(", ")}`,
      );
    }

    const target = data.data.stagedUploadsCreate.stagedTargets[0];
    const params = target.parameters;
    const url = target.url;
    const resourceUrl = target.resourceUrl;

    console.log("✅ Staged upload created successfully:", {
      url: url,
      resourceUrl: resourceUrl,
      parametersCount: params.length,
    });

    // 3. Upload file lên S3
    console.log("3. Uploading file to S3...");
    const form = new FormData();
    params.forEach(({ name, value }: { name: string; value: string }) => {
      form.append(name, value);
      console.log(`Form param: ${name} = ${value}`);
    });

    console.log("Appending file to form:", {
      filename: file.name,
      bufferLength: buffer?.length || 0,
    });
    form.append("file", buffer, { filename: file.name }); // Thêm filename vào options

    console.log("Sending POST request to S3...");
    const s3Response = await axios.post(url, form, {
      headers: {
        ...form.getHeaders(),
      },
    });
    console.log("✅ S3 upload successful, status:", s3Response.status);

    // 4. Tạo file trong Shopify
    console.log("4. Creating file record in Shopify...");
    const createFileQuery = `mutation fileCreate($files: [FileCreateInput!]!) {
          fileCreate(files: $files) {
              files {
                  id
                  alt
                  ... on MediaImage {
                      alt
                      fileStatus
                      image {
                          url
                      }
                  }
                  ... on GenericFile {
                    id
                    fileStatus
                    url
                    alt
                  }
                 
              }
              userErrors {
                  field
                  message
              }
          }
      }`;

    const createFileVariables = {
      files: {
        alt: file.name,
        contentType: contentType,
        originalSource: resourceUrl,
      },
    };

    console.log("File create variables:", createFileVariables);
    const createFileResult = await admin.graphql(createFileQuery, {
      variables: createFileVariables,
    });
    const fileData = await createFileResult.json();
    console.log("File create response:", JSON.stringify(fileData, null, 2));

    if (fileData.data?.fileCreate?.userErrors?.length > 0) {
      console.error(
        "❌ File create user errors:",
        fileData.data.fileCreate.userErrors,
      );
      throw new Error(
        `File creation failed: ${fileData.data.fileCreate.userErrors.map((e: any) => e.message).join(", ")}`,
      );
    }

    // 5. Kiểm tra và chờ file được xử lý
    console.log("5. Checking file processing status...");
    if (fileData.data.fileCreate.files[0]) {
      const fileId = fileData.data.fileCreate.files[0].id;
      console.log("File ID:", fileId);

      const getFileStatusQuery = `
              query fileStatusPoll($ids:[ID!]!){
                  nodes(ids:$ids){
                      ... on MediaImage{
                          id
                          fileStatus
                          image{
                              url
                          }
                          alt
                      }
                      ... on GenericFile{
                          id
                          fileStatus
                          url
                          alt
                      }
                      ... on Video{
                          id
                          fileStatus
                          sources{
                            mimeType
                            url
                          }
                          alt
                      }
                     
                  }
              }`;

      let status = "PROCESSING";
      let fileUrl = "";
      let attempts = 0;
      const maxAttempts = 30; // Tối đa 30 lần thử (30 giây)
      let alt = "";

      console.log("Starting status polling...");
      while (status === "PROCESSING" && attempts < maxAttempts) {
        attempts++;
        console.log(`Status check attempt ${attempts}/${maxAttempts}...`);

        const getFileStatusRes = await admin.graphql(getFileStatusQuery, {
          variables: { ids: fileId },
        });
        const getFileStatus = await getFileStatusRes.json();
        console.log(
          "Status poll response:",
          JSON.stringify(getFileStatus, null, 2),
        );

        const fileNode = getFileStatus.data.nodes[0];
        console.log(
          "fileNode=============================",
          fileNode,
          "content type",
          contentType,
        );
        status = fileNode.fileStatus;

        if (status === "READY") {
          if (fileNode.alt) {
            alt = fileNode.alt;
          }
          if (fileNode.url) {
            fileUrl = fileNode.url;
          }
          if (fileNode.sources) {
            fileUrl = fileNode.sources[0].url;
          }
          if (fileNode.image) {
            fileUrl = fileNode.image.url;
          }

          // Get URL based on content type
          // if (contentType === "IMAGE" && fileNode.image) {
          //   fileUrl = fileNode.image.url;
          // } else if (contentType === "FILE" && fileNode.file) {
          //   fileUrl = fileNode.url;
          // } else if (contentType === "VIDEO" && fileNode.sources) {
          //   fileUrl = fileNode.sources[0].url;
          // }
          console.log("✅ File is ready, file URL:", fileUrl);
          break;
        }

        if (status === "FAILED") {
          console.error("❌ File processing failed");
          throw new Error("File processing failed");
        }

        console.log("File still processing, waiting 1 second...");
        await delay(1000); // Chờ 1 giây trước khi kiểm tra lại
      }

      if (status !== "READY") {
        console.error(
          "❌ File processing timeout after",
          maxAttempts,
          "attempts",
        );
        throw new Error("File processing timeout");
      }

      console.log("=== UPLOAD FILE TO SHOPIFY SUCCESS ===");
      return {
        id: fileId,
        alt: alt,
        imgUrl: fileUrl, // Keep imgUrl for backward compatibility
        url: fileUrl, // Add url field for clarity
        contentType: contentType,
        fileName: file.name,
      };
    }

    console.error("❌ No file created in response");
    return null;
  } catch (error) {
    console.error("=== UPLOAD FILE TO SHOPIFY ERROR ===");
    console.error("Error type:", typeof error);
    console.error(
      "Error message:",
      error instanceof Error ? error.message : "Unknown error",
    );
    console.error(
      "Error stack:",
      error instanceof Error ? error.stack : "No stack trace",
    );
    console.error("Full error object:", error);
    throw error;
  }
};

export const deleteFileFromShopify = async (admin: any, fileId: string[]) => {
  try {
    const deleteFileQuery = `mutation fileDelete($fileIds: [ID!]!) {
          fileDelete(fileIds: $fileIds) {
            deletedFileIds
            userErrors {
              field
              message
            }
          }
        }`;

    const data = await admin.graphql(deleteFileQuery, {
      variables: { fileIds: fileId },
    });

    return await data.json();
  } catch (error) {
    console.error("Delete error:", error);
    throw error;
  }
};

export const fetchShopBrandColors = async (
  storefront: StorefrontApiContext,
) => {
  const response = await storefront.graphql(
    `query shopBrandColors {
      shop {
        brand {
          colors {
            primary {
              background,
              foreground
            }
            secondary {
              background,
              foreground
            }
          }
        }
      }
    }`,
  );

  const data = await response.json();
  return data.data?.shop?.brand?.colors;
};

export const createStoreFrontAccessToken = async (
  storefront: StorefrontApiContext,
) => {
  const response = await storefront.graphql(
    `mutation StorefrontAccessTokenCreate($input: StorefrontAccessTokenInput!) {
        storefrontAccessTokenCreate(input: $input) {
          userErrors {
            field
            message
          }
          shop {
            id
          }
          storefrontAccessToken {
            accessScopes {
              handle
            }
            accessToken
            title
          }
        }
      }`,
    {
      variables: {
        input: {
          title: "New Storefront Access Token",
        },
      },
    },
  );

  const data = await response.json();
  return data.data?.storefrontAccessTokenCreate?.storefrontAccessToken
    ?.accessToken;
};

export const getStorefrontAccessToken = async (admin: any) => {
  try {
    const response = await admin.graphql(
      `query storefrontAccessToken {
        shop {
          storefrontAccessTokens(first:10) {
            edges {
              node {
                accessToken
              }
            }
          }
        }
      }`,
    );

    const data = await response.json();
    return data.data?.shop?.storefrontAccessTokens?.edges[0]?.node?.accessToken;
  } catch (error) {
    console.error("Get storefront access token error:", error);
    return null;
  }
};
