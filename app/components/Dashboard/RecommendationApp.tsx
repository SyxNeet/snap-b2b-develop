import {
  BlockStack,
  Card,
  Icon,
  InlineGrid,
  InlineStack,
  Link,
  Text,
} from "@shopify/polaris";
import { StarFilledIcon, XIcon } from "@shopify/polaris-icons";

interface Props {
  onClose: () => void;
}

interface IRecommendationProp {
  title: string;
  desc: string;
  src: string;
  star: string;
  plan: string;
  link: string;
}

const RecommendationData: IRecommendationProp[] = [
  {
    title: "Snap Preorder & Notify Me",
    desc: "Stop losing sale with preorder, back in stock and partial payment",
    src: "https://cdn.shopify.com/s/files/1/0584/0954/9901/files/Snap-Preorder-Logo.svg?v=1749453702",
    star: "4.8",
    plan: "Free plan available",
    link: "https://apps.shopify.com/snap-preorder-backorder?utm_source=B2B+recommendation&utm_medium=cross+promotion",
  },
  {
    title: "Snap Price Design Badge & Icon",
    desc: "Improve add to cart rate with stunning price badges & layouts",
    src: "https://cdn.shopify.com/s/files/1/0584/0954/9901/files/Snap-Price-Logo_519df963-6906-469d-b983-80f8b029e3ed.svg?v=1749453702",
    star: "5.0",
    plan: "Free ",
    link: "https://apps.shopify.com/snap-price-design-icon?utm_source=B2B+recommendation&utm_medium=cross+promotion",
  },
  {
    title: "Snap Slide Cart & Progress Bar",
    desc: "All-in-one cart builder solution with diverse slide cart drawer, progress bar, cart upsell, trust badges & much more",
    src: "https://cdn.shopify.com/s/files/1/0584/0954/9901/files/Snap-Cart-Logo_9bec5606-bf7d-47b5-9af0-b592c43fc684.svg?v=1749453701",
    star: "4.8",
    plan: "Free for limited time",
    link: "https://apps.shopify.com/snap-cart-drawer-cart-upsell?utm_source=B2B+recommendation&utm_medium=cross+promotion",
  },
  {
    title: "Snap Coupons Discounts in cart",
    desc: "Create multiple stunning coupon discounts, coupon code applied on both product and cart page",
    src: "https://cdn.shopify.com/s/files/1/0584/0954/9901/files/Snap-Coupon-Logo.svg?v=1749453701",
    star: "5.0",
    plan: "Free for limited time",
    link: "https://apps.shopify.com/snap-coupon?utm_source=B2B+recommendation&utm_medium=cross+promotion",
  },
];

const RecommendationApp = (props: Props) => {
  return (
    <div className="relative group">
      <Card roundedAbove="xs">
        <BlockStack gap="400">
          <Text as="h2" variant="headingSm">
            Boost your store performance with our trusted apps
          </Text>

          <InlineGrid
            gap="400"
            columns={{ xs: 1, md: "2fr 1fr" }}
            alignItems="center"
          >
            <InlineGrid
              gap="400"
              columns={{ xs: 1, sm: 2 }}
              alignItems="center"
            >
              {RecommendationData.map((item, index) => {
                return (
                  <InlineStack key={index} gap="400" align="start" wrap={false}>
                    <div className="flex w-[42px] h-[42px] aspect-square flex-shrink-0 rounded overflow-hidden">
                      <img
                        className="w-full h-full"
                        src={item.src}
                        alt="Logo App"
                      />
                    </div>

                    <BlockStack gap="100">
                      <Link monochrome url={item.link} target="_blank">
                        <Text as="h2" variant="bodyMd" fontWeight="medium">
                          {item.title}
                        </Text>
                      </Link>

                      <InlineStack gap="150" align="start" blockAlign="center">
                        <InlineStack
                          gap="050"
                          wrap={false}
                          align="start"
                          blockAlign="center"
                        >
                          <span className="flex aspect-square flex-shrink-0 text-[#FDC355] w-[20px] h-[20px]">
                            <Icon source={StarFilledIcon} tone="inherit" />
                          </span>

                          <span className="w-[4px] h-[4px] rounded-full bg-[#8A8A8A]"></span>
                        </InlineStack>

                        <Text as="span" variant="bodySm" tone="subdued">
                          {item.star}
                        </Text>

                        <Text as="span" variant="bodySm" tone="subdued">
                          {item.plan}
                        </Text>
                      </InlineStack>

                      <Text as="span" variant="bodySm" tone="subdued">
                        {item.desc}
                      </Text>
                    </BlockStack>
                  </InlineStack>
                );
              })}
            </InlineGrid>

            <div
              className="flex rounded-xl p-4 overflow-hidden"
              style={{
                backgroundPosition: "center",
                backgroundSize: "cover",
                backgroundRepeat: "no-repeat",
                backgroundImage:
                  'url("https://cdn.shopify.com/s/files/1/0584/0954/9901/files/Background-box-wi.png?v=1749453865")',
              }}
            >
              <BlockStack gap="300">
                <BlockStack gap="150">
                  <div className="flex w-[60px] h-[60px] aspect-square flex-shrink-0 rounded-lg overflow-hidden">
                    <img
                      className="w-full h-full"
                      src="https://cdn.shopify.com/s/files/1/0584/0954/9901/files/BOGO-Logo.png?v=1749453702"
                      alt="Logo App"
                    />
                  </div>

                  <Text as="h3" variant="bodyLg" fontWeight="medium">
                    BOGO+ Free Gift & Buy X Get Y
                  </Text>

                  <InlineStack gap="150" align="start" blockAlign="center">
                    <InlineStack
                      gap="050"
                      wrap={false}
                      align="start"
                      blockAlign="center"
                    >
                      <span className="flex aspect-square flex-shrink-0 text-[#FDC355] w-[20px] h-[20px]">
                        <Icon source={StarFilledIcon} tone="inherit" />
                      </span>

                      <span className="w-[4px] h-[4px] rounded-full bg-[#8A8A8A]"></span>
                    </InlineStack>

                    <Text as="span" variant="bodySm" tone="subdued">
                      4.8
                    </Text>

                    <Text as="span" variant="bodySm" tone="subdued">
                      Free plan available
                    </Text>
                  </InlineStack>

                  <Text as="span" variant="bodySm" tone="subdued">
                    Increase B2B sales volume by BOGO, Free Gift, Buy X Get Y &
                    reward bars
                  </Text>
                </BlockStack>

                <a
                  className="flex w-fit py-[6px] px-[12px] rounded-lg overflow-hidden bg-[#FDC355] text-[#303030] text-[12px] font-[550] leading-[16px] hover:scale-105 transition-transform duration-300"
                  href="https://apps.shopify.com/discos-smart-bogo-cart-upsell?utm_source=B2B+recommendation&utm_medium=cross+promotion"
                  target="_blank"
                  rel="noreferrer"
                >
                  Try FREE now
                </a>
              </BlockStack>
            </div>
          </InlineGrid>
        </BlockStack>
      </Card>

      <button
        className="invisible group-hover:visible absolute top-2 right-2 p-1 bg-[#fff9] text-[#8a8a8a] backdrop-blur rounded-lg hover:text-[#616161] hover:bg-[#f1f1f1] transition-colors duration-300"
        onClick={props.onClose}
      >
        <Icon source={XIcon} tone="inherit" />
      </button>
    </div>
  );
};

export default RecommendationApp;
