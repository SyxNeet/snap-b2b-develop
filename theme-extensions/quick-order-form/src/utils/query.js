const gql = String.raw;

export const queryProductsInCollection = gql`
  query getProductsInCollection(
    $collectionId: ID!
    $productsFirst: Int
    $productsAfter: String
    $productsBefore: String
    $productsLast: Int
    $country: CountryCode
  ) @inContext(country: $country) {
    collection(id: $collectionId) {
      products(
        first: $productsFirst
        after: $productsAfter
        before: $productsBefore
        last: $productsLast
      ) {
        edges {
          cursor
          node {
            availableForSale
            id
            handle
            onlineStoreUrl
            title
            collections(first: 250) {
              nodes {
                id
              }
            }
            featuredImage {
              url
            }
            priceRange {
              minVariantPrice {
                amount
                currencyCode
              }
              maxVariantPrice {
                amount
                currencyCode
              }
            }
            compareAtPriceRange {
              minVariantPrice {
                amount
              }
              maxVariantPrice {
                amount
              }
            }
            variants(first: 250) {
              nodes {
                availableForSale
                id
                sku
                title
                price {
                  amount
                  currencyCode
                }
                image {
                  url
                }
                quantityAvailable
                compareAtPrice {
                  amount
                }
              }
            }
            totalInventory
          }
        }
        pageInfo {
          hasNextPage
          hasPreviousPage
        }
      }
    }
  }
`;

export const queryCollections = gql`
  query getCollection($ids: [ID!]!) {
    nodes(ids: $ids) {
      ... on Collection {
        id
        title
      }
    }
  }
`;

export const queryAllCollections = gql`
  query getAllCollections($query: String, $first: Int, $after: String) {
    collections(first: $first, query: $query, after: $after) {
      edges {
        cursor
        node {
          id
          title
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
`;

export const queryAllProducts = gql`
  query getAllProducts(
    $productsFirst: Int
    $productsAfter: String
    $productsBefore: String
    $productsLast: Int
    $productTitle: String
    $country: CountryCode
  ) @inContext(country: $country) {
    products(
      first: $productsFirst
      after: $productsAfter
      before: $productsBefore
      last: $productsLast
      query: $productTitle
    ) {
      edges {
        cursor
        node {
          availableForSale
          id
          handle
          onlineStoreUrl
          title
          collections(first: 250) {
            nodes {
              id
            }
          }
          featuredImage {
            url(transform: { preferredContentType: WEBP })
          }
          priceRange {
            minVariantPrice {
              amount
              currencyCode
            }
            maxVariantPrice {
              amount
              currencyCode
            }
          }
          compareAtPriceRange {
            minVariantPrice {
              amount
            }
            maxVariantPrice {
              amount
            }
          }
          variants(first: 250) {
            nodes {
              availableForSale
              id
              sku
              title
              price {
                amount
                currencyCode
              }
              image {
                url
              }
              quantityAvailable
              compareAtPrice {
                amount
              }
            }
          }
          totalInventory
        }
      }
      pageInfo {
        hasNextPage
        hasPreviousPage
      }
    }
  }
`;

export const queryProductsByIds = gql`
  query getProductByIds($ids: [ID!]!, $country: CountryCode)
  @inContext(country: $country) {
    nodes(ids: $ids) {
      ... on Product {
        id
        handle
        onlineStoreUrl
        availableForSale
        title
        collections(first: 250) {
          nodes {
            id
            title
          }
        }
        featuredImage {
          url(transform: { preferredContentType: WEBP })
        }
        priceRange {
          minVariantPrice {
            amount
            currencyCode
          }
          maxVariantPrice {
            amount
            currencyCode
          }
        }
        compareAtPriceRange {
          minVariantPrice {
            amount
          }
          maxVariantPrice {
            amount
          }
        }
        variants(first: 250) {
          pageInfo {
            hasNextPage
            endCursor
          }
          nodes {
            id
            sku
            title
            availableForSale
            price {
              amount
              currencyCode
            }
            image {
              url
            }
            quantityAvailable
            compareAtPrice {
              amount
            }
          }
        }
        totalInventory
      }
    }
  }
`;

export const queryProductCollectionsByIds = gql`
  query getProductCollectionsByIds($ids: [ID!]!, $country: CountryCode)
  @inContext(country: $country) {
    nodes(ids: $ids) {
      ... on Product {
        id
        collections(first: 250) {
          nodes {
            id
            title
          }
        }
      }
    }
  }
`;

/** Follow-up pages when a product has more than 250 variants (Storefront max per request). */
export const queryProductVariantsPage = gql`
  query ProductVariantPage($id: ID!, $after: String!, $country: CountryCode)
  @inContext(country: $country) {
    product(id: $id) {
      variants(first: 250, after: $after) {
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          id
          sku
          title
          availableForSale
          price {
            amount
            currencyCode
          }
          image {
            url
          }
          quantityAvailable
          compareAtPrice {
            amount
          }
        }
      }
    }
  }
`;

export const searchProductQuery = gql`
  query SearchProducts($productTitle: String, $country: CountryCode)
  @inContext(country: $country) {
    products(first: 250, query: $productTitle) {
      edges {
        cursor
        node {
          availableForSale
          id
          handle
          onlineStoreUrl
          title
          collections(first: 250) {
            nodes {
              id
            }
          }
          featuredImage {
            url(transform: { preferredContentType: WEBP })
          }
          priceRange {
            minVariantPrice {
              amount
              currencyCode
            }
            maxVariantPrice {
              amount
              currencyCode
            }
          }
          compareAtPriceRange {
            minVariantPrice {
              amount
            }
            maxVariantPrice {
              amount
            }
          }
          variants(first: 10) {
            nodes {
              availableForSale
              id
              sku
              title
              price {
                amount
                currencyCode
              }
              image {
                url
              }
              quantityAvailable
              compareAtPrice {
                amount
              }
            }
          }
          totalInventory
        }
      }
      pageInfo {
        hasNextPage
        hasPreviousPage
      }
    }
  }
`;

export const cartCheckoutUrlQuery = gql`
  query getCartCheckoutUrl($id: ID!) {
    cart(id: $id) {
      checkoutUrl
    }
  }
`;

export const cartCreateGql = gql`
  mutation cartCreate($input: CartInput) {
    cartCreate(input: $input) {
      cart {
        checkoutUrl
      }
      userErrors {
        field
        message
      }
    }
  }
`;
