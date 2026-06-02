import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/node";
import { useNavigate } from "@remix-run/react";
import { Page } from "@shopify/polaris";
import OrderLimitListTable from "~/components/Order/OrderLimitListTable";
import {
  bulkUpdateStatusOrderLimit,
  deleteOrderLimitByIds,
  getAllOrderLimits,
} from "~/modules/order-limit/order-limit.server";
import { authenticate } from "~/services/shopify.server";

export const meta: MetaFunction = () => {
  return [{ title: "Order Limit List" }];
};

export async function loader({ params, request }: LoaderFunctionArgs) {
  const { session } = await authenticate.admin(request);

  const orderLimits = await getAllOrderLimits(session.shop);

  return {
    success: true,
    orderLimits,
  };
}

export async function action({ request }: ActionFunctionArgs) {
  const { session, admin } = await authenticate.admin(request);
  const requestBody = await request.json();
  const action = requestBody.action;
  const data = requestBody.data;

  switch (action) {
    case "delete": {
      try {
        await deleteOrderLimitByIds(data.ids, session.shop, admin.graphql);
        return {
          success: true,
          message: "Deleted successfully",
        };
      } catch (error) {
        return {
          success: false,
          message:
            error instanceof Error ? error.message : "Something went wrong",
        };
      }
    }
    case "bulkActivate": {
      try {
        await bulkUpdateStatusOrderLimit(
          data.ids.map((id: string) => +id),
          session.shop,
          true,
          admin.graphql,
        );
        return {
          success: true,
          message: "Rule activated",
        };
      } catch (error) {
        return {
          success: false,
          message:
            error instanceof Error ? error.message : "Something went wrong",
        };
      }
    }
    case "bulkDeactivate": {
      try {
        await bulkUpdateStatusOrderLimit(
          data.ids.map((id: string) => +id),
          session.shop,
          false,
          admin.graphql,
        );
        return {
          success: true,
          message: "Rule deactivated",
        };
      } catch (error) {
        return {
          success: false,
          message:
            error instanceof Error ? error.message : "Something went wrong",
        };
      }
    }

    default:
      break;
  }

  return {
    success: true,
  };
}

export default function OrderLimit() {
  const navigate = useNavigate();

  return (
    <Page
      title="Order limit"
      fullWidth
      backAction={{
        content: "Order",
        onAction: () => navigate("/app/order"),
      }}
      primaryAction={{
        content: "Add new order limit",
        onAction: () => navigate("/app/order/order-limit/new"),
      }}
    >
      <OrderLimitListTable />
    </Page>
  );
}
