import prisma from "./db.server";

export async function removeOrderAttributes(
  graphql: any,
  orderId: string,
  note_attributes: any[] | null | undefined,
) {
  if (!note_attributes || note_attributes.length === 0) {
    return;
  }
  const response = await graphql(
    `
      mutation removeOrderAttributes($input: OrderInput!) {
        orderUpdate(input: $input) {
          order {
            id
            customAttributes {
              key
              value
            }
          }
          userErrors {
            field
            message
          }
        }
      }
    `,
    {
      variables: {
        input: {
          id: orderId,
          customAttributes: note_attributes
            .filter(
              (item: any) =>
                item.name !== "snap_b2b_data" &&
                item.name !== "_agentClientInfo",
            )
            .map((item) => ({
              key: item.name,
              value: item.value,
            })),
        },
      },
    },
  );

  const data = await response.json();

  return data;
}

export async function checkOrderIsB2B(order: any, shop: string) {
  const discount_applications = order.discount_applications as any[];

  if (discount_applications.length > 0) {
    for (const discount_application of discount_applications) {
      const title = discount_application.title as string;

      const b2bSetting = await prisma.settingB2BPricing.findFirst({
        where: {
          shop,
          name: title,
        },
      });

      if (b2bSetting) {
        return true;
      }
    }
  }

  return false;
}
