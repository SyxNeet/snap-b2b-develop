import { LoaderFunctionArgs } from "@remix-run/node";
import { authenticate } from "~/services/shopify.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  try {
    const { admin } = await authenticate.admin(request);

    // Get product ID from URL search params
    const url = new URL(request.url);
    const productId = url.searchParams.get("id");

    if (!productId) {
      return new Response("Product ID is required", { status: 400 });
    }

    const productResponse = await admin.graphql(
      `#graphql
      query GetProduct($id: ID!) {
        product(id: $id) {
          id
          title
          featuredImage {
            url
          }
          priceRangeV2 {
            minVariantPrice {
              amount
              currencyCode
            }
            maxVariantPrice {
              amount
              currencyCode
            }
          }
          variants(first: 1) {
            nodes {
              id
              title
              price
              image {
                url
              }
              availableForSale
            }
          }
        }
      }`,
      {
        variables: {
          id: productId,
        },
      },
    );

    const productData = await productResponse.json();

    // Check for GraphQL errors (using type assertion to handle Shopify response)
    const responseData = productData as any;
    if (responseData.errors && responseData.errors.length > 0) {
      console.error("GraphQL errors:", responseData.errors);
      return new Response("Failed to fetch product data", { status: 500 });
    }

    // Return raw product data without tax calculations
    return responseData.data.product;
  } catch (error) {
    console.error("Error fetching product:", error);
    return new Response(
      error instanceof Error ? error.message : "Internal server error",
      { status: 500 },
    );
  }
};
