import { BlockStack, InlineGrid } from "@shopify/polaris";
import type { Field } from "@shopify/react-form";
import { Card } from "antd";

interface Props {
  page: Field<"index" | "auto" | "contact">;
}

export const ChooseInstallMethod = ({ page }: Props) => {
  return (
    <div className="flex justify-center h-full">
      <InlineGrid gap="800" columns={{ md: "1fr 2.6fr" }}>
        <div className="flex items-center justify-center">
          <img
            className="w-[180px] flex-shrink-0 h-[187px] max-w-full object-cover object-center"
            src="/svg/chat-bot-install.svg"
            alt="Chat bot svg"
          />
        </div>

        <BlockStack gap="400" align="center" inlineAlign="center">
          <Card
            hoverable
            style={{ marginRight: "10px" }}
            onClick={() => page.onChange("auto")}
          >
            <img
              className="aspect-square w-8 h-8"
              src="/svg/auto-install.svg"
              alt="Computer settings"
            />

            <p className="text-[14px] font-semibold leading-5 mt-1 mb-[10px]">
              Automatic installation (for free Shopify theme only)
            </p>

            <p className="text-[13px] font-normal leading-5 text-[#616161]">
              Our pricing codes can be installed automatically with one click
              for free Shopify theme. Choose this option if you’re using one.
            </p>
          </Card>

          <Card
            hoverable
            style={{ marginRight: "10px" }}
            onClick={() => page.onChange("contact")}
          >
            <img
              className="aspect-square w-8 h-8"
              src="/svg/customer-support.svg"
              alt="Computer settings"
            />

            <p className="text-[14px] font-semibold leading-5 mt-1 mb-[10px]">
              Contact support for installation
            </p>

            <p className="text-[13px] font-normal leading-5 text-[#616161]">
              Request our support team to help with installation. Receive help
              within 1-2 working days (Mon-Fri)
            </p>
          </Card>
        </BlockStack>
      </InlineGrid>
    </div>
  );
};
