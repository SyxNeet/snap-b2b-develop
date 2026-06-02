import { useFetcher, useLoaderData } from "@remix-run/react";
import { Banner, Button } from "@shopify/polaris";
import { useEffect } from "react";

export default function BannerAfterIntegratedKlaviyo() {
  const fetcher = useFetcher<any>();
  const loaderData = useLoaderData<any>();

  function handleDisconnectKlaviyo() {
    fetcher.submit(
      {
        _action: loaderData.klaviyoApiKey ? "disconnect" : "connect",
      },
      {
        method: "post",
        encType: "application/json",
        action: "/app/automation",
      },
    );
  }

  useEffect(() => {
    if (fetcher.data) {
      if (fetcher.data.success) {
        shopify.toast.show(
          fetcher.data._action === "connect"
            ? "Integrated successfully"
            : "Disconnected successfully",
        );
      }
    }
  }, [fetcher.data]);

  return (
    <Banner title="You're sending email through Klaviyo" tone="info">
      <p>
        You're sending email through Klaviyo. Email limit depends on your plan
        with Klaviyo.{" "}
        <Button
          variant="plain"
          tone="critical"
          onClick={handleDisconnectKlaviyo}
        >
          Disconnect with Klaviyo
        </Button>
      </p>
    </Banner>
  );
}
