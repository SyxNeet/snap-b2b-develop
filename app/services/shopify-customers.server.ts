import { unauthenticated } from "./shopify.server";

export const getCustomers = async (
  graphql: any,
  params: {
    first: number;
    after?: string | null;
    before?: string | null;
    query?: string | null;
  },
) => {
  const response = await graphql(
    `
      query getCustomers(
        $first: Int
        $after: String
        $before: String
        $query: String
      ) {
        customers(
          first: $first
          after: $after
          before: $before
          query: $query
        ) {
          edges {
            cursor
            node {
              id
              displayName
              defaultEmailAddress {
                emailAddress
              }
            }
          }
          pageInfo {
            hasNextPage
            endCursor
          }
        }
      }
    `,
    {
      variables: params,
    },
  );

  const data = await response.json();

  return data;
};

export async function removeCustomerTags(
  shop: string,
  customerId: string,
  tags: string[],
) {
  const { admin } = await unauthenticated.admin(shop);

  // Remove previous tag
  await admin.graphql(
    `mutation removeCustomerTags($customerId: ID!, $tags: [String!]!) {
      tagsRemove(id: $customerId, tags: $tags) {
        node {
          id
        }
        userErrors {
          message
        }
      }
    }`,
    {
      variables: {
        customerId: customerId,
        tags: tags,
      },
    },
  );
}

export async function addCustomerTags(
  shop: string,
  customerId: string,
  tags: string[],
) {
  const { admin } = await unauthenticated.admin(shop);

  await admin.graphql(
    `mutation addCustomerTags($customerId: ID!, $tags: [String!]!) {
    tagsAdd(id: $customerId, tags: $tags) {
      node {
        id
      }
      userErrors {
        message
      }
    }
  }`,
    {
      variables: {
        customerId: customerId,
        tags: tags,
      },
    },
  );
}

export async function updateCustomerNote(
  shop: string,
  customerId: string,
  note: string,
) {
  const { admin } = await unauthenticated.admin(shop);

  await admin.graphql(
    `mutation updateCustomerNote($customerId: ID!, $note: String!) {
      customerUpdate(input: {id: $customerId, note: $note}) {
        customer {
          id
          note
        }
        userErrors {
          field
          message
        }
      }
    }`,
    {
      variables: {
        customerId: customerId,
        note,
      },
    },
  );
}

export async function removeCustomerNote(shop: string, customerId: string) {
  const { admin } = await unauthenticated.admin(shop);

  await admin.graphql(
    `mutation updateCustomerNote($customerId: ID!, $note: String!) {
      customerUpdate(input: {id: $customerId, note: $note}) {
        customer {
          id
          note
        }
        userErrors {
          field
          message
        }
      }
    }`,
    {
      variables: {
        customerId: customerId,
        note: "",
      },
    },
  );
}

/**
 * Apply tax exemption for a customer (e.g. after VAT verification).
 * Uses Shopify customerUpdate with taxExempt: true.
 */
export async function applyTaxExemption(
  shop: string,
  customerId: string,
  taxExempt: boolean,
) {
  const { admin } = await unauthenticated.admin(shop);

  const gid = customerId.startsWith("gid://")
    ? customerId
    : `gid://shopify/Customer/${customerId}`;

  const response = await admin.graphql(
    `mutation customerUpdateTaxExempt($input: CustomerInput!) {
      customerUpdate(input: $input) {
        customer {
          id
          taxExempt
        }
        userErrors {
          field
          message
        }
      }
    }`,
    {
      variables: {
        input: {
          id: gid,
          taxExempt,
        },
      },
    },
  );

  const json = await response.json();
  const data = json.data?.customerUpdate;
  if (data?.userErrors?.length) {
    throw new Error(
      data.userErrors.map((e: { message: string }) => e.message).join(", "),
    );
  }
  return data?.customer;
}
