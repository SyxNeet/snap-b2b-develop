const gql = String.raw;
export const queryProductsByIdsGql = gql`
  query getProductByIds($ids: [ID!]!, $country: CountryCode)
  @inContext(country: $country) {
    nodes(ids: $ids) {
      ... on Product {
        id
        variants(first: 250) {
          nodes {
            id
            price {
              amount
              currencyCode
            }
            compareAtPrice {
              amount
              currencyCode
            }
            availableForSale
          }
        }
        collections(first: 250) {
          nodes {
            id
          }
        }
      }
    }
  }
`;

export const queryCartGql = gql`
  query cart($id: ID!) {
    cart(id: $id) {
      id
      lines(first: 100) {
        nodes {
          id
          merchandise {
            ... on ProductVariant {
              availableForSale
              id
              product {
                id
              }
            }
          }
        }
      }
    }
  }
`;

export const updateCartAttributeGql = gql`
  mutation cartAttributesUpdate($attributes: [AttributeInput!]!, $cartId: ID!) {
    cartAttributesUpdate(attributes: $attributes, cartId: $cartId) {
      cart {
        id
      }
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
