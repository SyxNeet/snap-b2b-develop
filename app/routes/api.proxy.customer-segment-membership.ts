import type { LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";

import { authenticate } from "~/services/shopify.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  try {
    const { admin, session } = await authenticate.public.appProxy(request);
    if (!session) throw new Error("unauthorized");
    const searchParams = new URL(request.url).searchParams;
    const customerId: string = searchParams.get("customerId") as any;
    const segmentIds: string[] = searchParams
      .get("segmentIds")
      ?.split(",") as any;
    const response = await admin.graphql(
      `query customerSegmentMembership($customerId: ID!, $segmentIds: [ID!]!) {
        customerSegmentMembership(customerId: $customerId, segmentIds: $segmentIds) {
          memberships {
            isMember
            segmentId
          }
        }
      }`,
      {
        variables: {
          customerId: "gid://shopify/Customer/" + customerId,
          segmentIds: segmentIds.map((id) => "gid://shopify/Segment/" + id),
        },
      },
    );
    const {
      data: {
        customerSegmentMembership: { memberships },
      },
    } = await response.json();

    return json(
      {
        success: true,
        isMember: memberships.some((m: any) => m.isMember),
      },
      {
        headers: {
          "Cache-Control": `public, max-age=120`,
        },
      },
    );
  } catch (error: any) {
    console.dir(error, { depth: 10 });
    return json({
      success: false,
      isMember: false,
      error: error instanceof Error ? error.message : JSON.stringify(error),
    });
  }
};
