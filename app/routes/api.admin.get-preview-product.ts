import { type ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "~/services/shopify.server";

export async function action({ request }: ActionFunctionArgs) {
  const { admin } = await authenticate.admin(request);
  const body = await request.json();
  const { applyTo } = body;

  switch (applyTo) {
    case "all-products": {
      const product = await admin.graphql(
        `query GetFirstProduct {
            products(first: 1) {
              nodes {
                id
                title
                featuredMedia {
                  preview {
                    image {
                      url
                    }
                  }
                }
                variants(first: 1) {
                  nodes {
                    title
                    price
                    compareAtPrice
                  }
                }
                hasOnlyDefaultVariant
              }
            }
          }`,
      );

      const productData = await product.json();

      return {
        product: productData.data.products.nodes[0],
      };
    }
    case "specific-products": {
      const productId = body.specificProducts[0].id;
      const product = await admin.graphql(
        `query GetFirstProduct($id: ID!) {
        product(id: $id) {
          id
          title
          featuredMedia {
            preview {
              image {
                url
              }
            }
          }
          variants(first: 1) {
            nodes {
              title
              price
              compareAtPrice
            }
          }
          hasOnlyDefaultVariant
        }
      }`,
        {
          variables: {
            id: productId,
          },
        },
      );

      const productData = await product.json();

      return {
        product: productData.data.product,
      };
    }
    case "specific-collections": {
      const collectionId = body.specificCollections[0].id;
      const product = await admin.graphql(
        `query GetFirstProductInCollections($id: ID!) {
        collection(id: $id) {
          products(first: 1) {
            nodes {
              id
              title
              featuredMedia {
                preview {
                  image {
                    url
                  }
                }
              }
              variants(first: 1) {
                nodes {
                  title
                  price
                  compareAtPrice
                }
              }
              hasOnlyDefaultVariant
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

      const productData = await product.json();

      return {
        product: productData.data.collection.products.nodes[0],
      };
    }
  }

  return {
    applyTo,
  };
}
