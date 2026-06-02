import { unauthenticated } from "./shopify.server";

export async function updateOrderNote(shop: string, id: string, note: string) {
  const { admin } = await unauthenticated.admin(shop);

  await admin.graphql(
    `mutation updateOrderNote($id: ID!, $note: String!) {
      orderUpdate(input: {id: $id, note: $note}) {
        order {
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
        id: id,
        note: note,
      },
    },
  );
}

export async function removeOrderTags(
  shop: string,
  id: string,
  tags: string[],
) {
  const { admin } = await unauthenticated.admin(shop);

  await admin.graphql(
    `mutation removeOrderTags($id: ID!, $tags: [String!]!) {
      tagsRemove(id: $id, tags: $tags) {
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
        id: id,
        tags: tags,
      },
    },
  );
}

export async function addOrderTags(shop: string, id: string, tags: string[]) {
  const { admin } = await unauthenticated.admin(shop);

  await admin.graphql(
    `mutation addOrderTags($id: ID!, $tags: [String!]!) {
      tagsAdd(id: $id, tags: $tags) {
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
        id: id,
        tags: tags,
      },
    },
  );
}
