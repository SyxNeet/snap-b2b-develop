import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/node";
import { json } from "@remix-run/node";
import {
  NavLink,
  Outlet,
  useBlocker,
  useLoaderData,
  useLocation,
  useNavigation,
  useRouteError,
} from "@remix-run/react";
import { NavMenu } from "@shopify/app-bridge-react";
import polarisStyles from "@shopify/polaris/build/esm/styles.css?url";
import { AppProvider } from "@shopify/shopify-app-remix/react";
import { boundary } from "@shopify/shopify-app-remix/server";
import { useEffect } from "react";
import prisma from "~/services/db.server";
import { ClarityProjectId, SAVE_BAR_ID } from "~/utils/constants";
import { authenticate } from "../services/shopify.server";
import { Clarity } from "../utils/clarity.client";
import mixpanel from "mixpanel-browser";
export const links = () => [{ rel: "stylesheet", href: polarisStyles }];

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const {
    session: { shop },
  } = await authenticate.admin(request);

  const merchant = await prisma.merchant.findFirst({
    where: {
      shop: shop,
    },
  });

  return json({ apiKey: process.env.SHOPIFY_API_KEY || "", shop, merchant });
};
export const meta: MetaFunction = () => {
  return [{ title: "index" }];
};

export default function App() {
  const { apiKey, shop, merchant } = useLoaderData<typeof loader>();
  const navigation = useNavigation();
  const location = useLocation();
  useEffect(() => {
    if (shopify?.loading) {
      if (navigation.state === "loading") {
        shopify.loading(true);
      } else {
        shopify.loading(false);
      }
      return () => shopify.loading(false);
    }
  }, [navigation.state]);

  useBlocker(({ currentLocation, nextLocation }) => {
    if (shopify?.saveBar?.hide) {
      if (currentLocation.pathname !== nextLocation.pathname) {
        shopify.saveBar.hide(SAVE_BAR_ID).catch(() => {});
      }
    }

    return false;
  });

  useEffect(() => {
    // Load Beacon loader script
    (function (e, t, n) {
      function a() {
        const s: any = t.getElementsByTagName("script")[0];
        const n: any = t.createElement("script");
        n.type = "text/javascript";
        n.async = true;
        n.src = "https://beacon-v2.helpscout.net";
        s.parentNode.insertBefore(n, s);
      }
      if (
        ((e.Beacon = n =
          function (t: any, n: any, a: any) {
            e.Beacon.readyQueue.push({ method: t, options: n, data: a });
          }),
        (n.readyQueue = []),
        t.readyState === "complete")
      ) {
        a();
      } else if (e.attachEvent) {
        e.attachEvent("onload", a);
      } else {
        e.addEventListener("load", a, false);
      }
    })(window, document, window.Beacon || function () {});

    // Wait a moment to ensure Beacon is ready
    const interval = setInterval(() => {
      if (typeof window.Beacon === "function") {
        window.Beacon("init", "65d97b7b-ed0d-4168-9f6d-cd8b7c140e18"); // <- your Beacon ID

        let shopifyPlan = "partner_test";
        const merchantShopifyPlan = merchant?.shopifyPlan || "";

        if (["Basic", "Basic Shopify"].includes(merchantShopifyPlan)) {
          shopifyPlan = "basic";
        } else if (["Grow"].includes(merchantShopifyPlan)) {
          shopifyPlan = "professional";
        } else if (
          ["Advanced", "Advanced Shopify"].includes(merchantShopifyPlan)
        ) {
          shopifyPlan = "unlimited";
        } else if (["Shopify Plus"].includes(merchantShopifyPlan)) {
          shopifyPlan = "shopify_plus";
        }

        window.Beacon("identify", {
          name: merchant?.shopOwner,
          email: merchant?.email,
          company: shop,
          jobTitle: merchant?.subscriptionPlan,
          "app-name": "snapb2b",
          "app-plan": ["free", "freeV0", "freeV1"].includes(
            merchant?.subscriptionPlan || "",
          )
            ? "free"
            : "paid",
          "shopify-plan": shopifyPlan,
        });
        window.Beacon("suggest", [
          "68f5d51d5708ce40b6c75a1f",
          "689f10e6ca2eff75928df1ac",
          "68662ea2011f620cfed5e1fe",
          "6863a79221502a797c4634d1",
          "68198135c984dd29595f454a",
        ]);
        clearInterval(interval);
      }
    }, 100);
    //mixpanel
    mixpanel.init("208c379f86152f026c4dcc516a70edfb", {
      debug: true,
      // track_pageview: true,
      persistence: "localStorage",
    });

    mixpanel.identify(shop);
    mixpanel.people.set({
      $name: merchant?.name,
      $email: merchant?.email,
      plan: merchant?.subscriptionPlan,
    });
  }, []);

  useEffect(() => {
    Clarity.init(ClarityProjectId);
    Clarity.identify(shop, undefined, undefined, shop);
  }, [location.pathname]); // eslint-disable-line

  return (
    <AppProvider isEmbeddedApp apiKey={apiKey}>
      <NavMenu>
        <NavLink to="/app" rel="home">
          Home
        </NavLink>
        <NavLink to="/app/price/list">Pricing</NavLink>
        <NavLink to="/app/order">Order</NavLink>
        <NavLink to="/app/registration">Registration</NavLink>
        <NavLink to="/app/quick-order-form">Quick order form</NavLink>
        <NavLink to="/app/tax-display">Tax settings</NavLink>
        <NavLink to="/app/translation">Translation</NavLink>
        <NavLink to="/app/app-plan">App plan</NavLink>
      </NavMenu>

      <Outlet />
    </AppProvider>
  );
}

// Shopify needs Remix to catch some thrown responses, so that their headers are included in the response.
export function ErrorBoundary() {
  return boundary.error(useRouteError());
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
