import { useFetcher, useLoaderData } from "@remix-run/react";
import { Icon, Spinner } from "@shopify/polaris";
import { ChevronRightIcon } from "@shopify/polaris-icons";
import styles from "~/styles/modal-rating.module.css";

export default function CTACopyRight() {
  const { copyrightStatus: isEnableCopyright, isReview } = useLoaderData<any>();
  const fetcher = useFetcher<{
    success: boolean;
    message: string;
  }>();

  const loading = fetcher.state !== "idle";

  const handleToggle = () => {
    if (isEnableCopyright && !isReview)
      shopify.modal.show("modal-rating-snap-b2b");
    fetcher.submit(
      {
        isEnableCopyright: !isEnableCopyright,
      },
      { method: "post", encType: "application/json" },
    );
  };

  return (
    <button
      className=" group flex items-center justify-center w-fit relative rounded-lg text-[12px] font-[550] leading-5 text-[#303030] shadow-[0_.8px_0_.9px_rgba(0,0,0,.15)] overflow-hidden"
      onClick={handleToggle}
      disabled={fetcher.state !== "idle"}
    >
      <span
        className={`inline-flex flex-row items-center gap-[2px] pl-3 pr-[6px] py-1 shadow-[0_.8px_0_.9px_rgba(0,0,0,.1)] active:shadow-[0_.8px_0_.9px_rgba(0,0,0,.1)_inset] ${isEnableCopyright ? styles.buttonDisableCopyright + " bg-[#fafafa] hover:bg-[#f7f7f7]" : styles.buttonEnableCopyright + " bg-[#E3E3E3] hover:bg-[#ccc]"}`}
      >
        {isEnableCopyright
          ? loading
            ? "Removing..."
            : "Remove branding"
          : loading
            ? "Enabling..."
            : "Enable branding"}
        {loading ? (
          <Spinner size="small" />
        ) : (
          <Icon source={ChevronRightIcon} />
        )}
      </span>
    </button>
  );
}
