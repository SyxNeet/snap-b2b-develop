import { Icon } from "@shopify/polaris";
import { ArrowLeftIcon } from "@shopify/polaris-icons";
import { useField } from "@shopify/react-form";
import AutoInstall from "./AutoInstall";
import { ChooseInstallMethod } from "./ChooseInstallMethod";
import { ContactSupport } from "./ContactSupport";

const pages = [
  {
    title: "Choose installation method",
    id: "index",
  },
  {
    title: "Automatic installation",
    id: "auto",
  },
  { title: "Contact support", id: "contact" },
];

export default function PriceInstall() {
  const page = useField<"index" | "auto" | "contact">("index");

  const renderPage = () => {
    switch (page.value) {
      case "index":
        return <ChooseInstallMethod page={page} />;

      case "auto":
        return <AutoInstall />;

      case "contact":
        return <ContactSupport />;
    }
  };

  return (
    <>
      <div className="w-full h-[75vh] lg:h-[65vh] mt-2 relative flex flex-col gap-3">
        <div className="flex gap-2 items-center">
          {page.value !== "index" && (
            <button onClick={() => page.onChange("index")}>
              <Icon source={ArrowLeftIcon} tone="base" />
            </button>
          )}
          <p className="text-[16px] font-[600] leading-normal">
            {pages.find((p) => p.id === page.value)?.title}
          </p>
        </div>
        {renderPage()}
      </div>
    </>
  );
}
