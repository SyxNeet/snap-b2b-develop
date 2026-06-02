import { LoaderFunctionArgs } from "@remix-run/node";
import { authenticate } from "~/services/shopify.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  try {
    const { admin } = await authenticate.admin(request);

    const productsResponse = await admin.graphql(
      `#graphql
      query GetFirstProduct {
        products(first: 10, query: "status:active") {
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
      }`,
    );

    const productsData = await productsResponse.json();

    // Check for GraphQL errors (using type assertion to handle Shopify response)
    const responseData = productsData as any;
    if (responseData.errors && responseData.errors.length > 0) {
      console.error("GraphQL errors:", responseData.errors);
      return new Response("Failed to fetch first product data", {
        status: 500,
      });
    }

    // Find first product with featuredImage or return first product
    const products = responseData.data.products.nodes;
    const productWithImage = products.find(
      (product: any) => product.featuredImage?.url,
    );
    const firstProduct = productWithImage || products[0] || null;

    return firstProduct;
  } catch (error) {
    console.error("Error fetching first product:", error);
    return new Response(
      error instanceof Error ? error.message : "Internal server error",
      { status: 500 },
    );
  }
};
