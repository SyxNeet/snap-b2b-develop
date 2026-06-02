import {
  json,
  unstable_createMemoryUploadHandler,
  unstable_parseMultipartFormData,
  type ActionFunctionArgs,
} from "@remix-run/node";
import { authenticate } from "~/services/shopify.server";

const gql = String.raw;

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin } = await authenticate.admin(request);

  const uploadHandler = unstable_createMemoryUploadHandler({
    maxPartSize: 5_000_000, // 5MB limit
  });

  const formData = await unstable_parseMultipartFormData(
    request,
    uploadHandler,
  );

  const file = formData.get("file") as File;

  if (!file) {
    return json(
      { success: false, message: "No file uploaded" },
      { status: 400 },
    );
  }

  const stagedUploadsQueryResult = await stagedUploadsCreate(file, admin);

  const target =
    stagedUploadsQueryResult.data.stagedUploadsCreate.stagedTargets[0];
  const { resourceUrl, parameters, url } = target;

  const form = new FormData();
  parameters.forEach(({ name, value }) => {
    form.append(name, value);
  });
  form.append("file", file);

  const headers = {};

  if (url.includes("amazon")) {
    headers["Content-Length"] = file.size + 5000;
  }

  // Post the file data to shopify's aws s3 bucket. After posting, we'll be able to use the resource url to create the file in Shopify.
  const uploadToS3Response = await fetch(url, {
    method: "POST",
    body: form,
    headers: {
      ...headers,
    },
  });

  if (!uploadToS3Response.ok) {
    return json(
      { success: false, message: "Upload file to AWS S3 fail" },
      {
        status: 400,
      },
    );
  }

  // Create the file in Shopify.
  const fileCreateResult = await createFile(admin, resourceUrl);

  return json({ success: true, data: fileCreateResult.data });
};

const createFile = async (admin: any, resourceUrl: string) => {
  const createFileQuery = gql`
    mutation fileCreate($input: [FileCreateInput!]!) {
      fileCreate(files: $input) {
        files {
          id
          alt
          preview {
            image {
              url
            }
          }
          fileStatus
          fileErrors {
            code
            details
            message
          }
        }
        userErrors {
          field
          message
        }
      }
    }
  `;

  // Variables - Determine contentType based on MIME type
  const contentType = resourceUrl.match(/\.(jpg|jpeg|png|gif|webp|svg)$/i) 
    ? "IMAGE" 
    : resourceUrl.match(/\.(mp4|mov|avi|webm)$/i)
    ? "VIDEO"
    : "FILE";
  
  const createFileVariables = {
    input: [
      {
        originalSource: resourceUrl,
        contentType: contentType,
      },
    ],
  };

  // Finally post the file to shopify. It should appear in Settings > Files.
  const createFileQueryResult = await admin.graphql(createFileQuery, {
    variables: createFileVariables,
  });

  const result = await createFileQueryResult.json();

  return result;
};

const stagedUploadsCreate = async (file: File, admin: any) => {
  const stagedUploadsQuery = gql`
    mutation StagedUploadsCreate($input: [StagedUploadInput!]!) {
      stagedUploadsCreate(input: $input) {
        stagedTargets {
          parameters {
            name
            value
            __typename
          }
          resourceUrl
          url
          __typename
        }
        userErrors {
          field
          message
          __typename
        }
        __typename
      }
    }
  `;

  const stagedUploadsVariables = {
    input: [
      {
        mimeType: file.type.toString(),
        filename: file.name.toString(),
        fileSize: file.size.toString(),
        resource: "FILE",
        httpMethod: "POST",
      },
    ],
  };

  const stagedUploadsQueryResult = await admin.graphql(stagedUploadsQuery, {
    variables: stagedUploadsVariables,
  });

  const result = await stagedUploadsQueryResult.json();

  return result;
};
