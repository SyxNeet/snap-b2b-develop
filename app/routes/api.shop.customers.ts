import { LoaderFunctionArgs } from "@remix-run/node";
import { authenticate } from "~/services/shopify.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin } = await authenticate.admin(request);
  const customerList = await admin.graphql(
    `#graphql
    query CustomerList {
      customers(first: 50) {
        nodes {
          id
          firstName
          lastName
          defaultEmailAddress {
            emailAddress
            marketingState
          }
        }
      }
  }`,
  );
  const data = (await customerList.json()).data.customers.nodes.map(
    (item: any) => {
      return {
        userName: `${item.firstName} ${item.lastName}`,
        email: item.defaultEmailAddress.emailAddress,
        id: item.id,
      };
    },
  );
  return data;
};
