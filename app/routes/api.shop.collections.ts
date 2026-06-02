import { LoaderFunctionArgs } from "@remix-run/node";
import { authenticate } from "~/services/shopify.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  try {
    const { admin } = await authenticate.admin(request);

    // Get collection ID from URL search params
    const url = new URL(request.url);
    const collectionId = url.searchParams.get("id");

    if (!collectionId) {
      return new Response("Collection ID is required", { status: 400 });
    }

    const collectionResponse = await admin.graphql(
      `#graphql
      query GetCollection($id: ID!) {
        collection(id: $id) {
          id
          title
          image {
            url
          }
          productsCount {
            count
          }
          handle
          products(first: 1) {
            nodes {
              id
              title
              featuredImage {
                url
              }
              variants(first: 1) {
                nodes {
                  id
                  price
                  availableForSale
                }
              }
            }
          }
        }
      }`,
      {
        variables: {
          id: collectionId,
        },
      },
    );

    const collectionData = await collectionResponse.json();

    // Check for GraphQL errors (using type assertion to handle Shopify response)
    const responseData = collectionData as any;
    if (responseData.errors && responseData.errors.length > 0) {
      console.error("GraphQL errors:", responseData.errors);
      return new Response("Failed to fetch collection data", { status: 500 });
    }

    // Return raw collection data
    return responseData.data.collection;
  } catch (error) {
    console.error("Error fetching collection:", error);
    return new Response(
      error instanceof Error ? error.message : "Internal server error",
      { status: 500 },
    );
  }
};
