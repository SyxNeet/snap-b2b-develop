import { useLoaderData } from "@remix-run/react";
import {
  BlockStack,
  Button,
  Card,
  Icon,
  InlineGrid,
  Text,
} from "@shopify/polaris";
import { XIcon } from "@shopify/polaris-icons";
import { useMemo } from "react";

interface Props {
  onClose: () => void;
  hasReviewed: boolean;
  installationDate: Date;
  reinstallDate?: Date;
}

const getBannerContent = (
  daysSinceInstall: number,
  totalOrders: number,
  totalRevenue: number,
  moneyFormat: string,
  dateToUse: Date,
) => {
  // Check if the installation date and reinstall date are before 4/25/2025 to not show the banner for 1 month because it contains totalOrders and totalRevenue
  const startDateSaveTotalOrdersTotalRevenue = new Date("2025-04-25");
  startDateSaveTotalOrdersTotalRevenue.setUTCHours(0, 0, 0, 0);

  if (daysSinceInstall >= 30 && daysSinceInstall < 32) {
    const installDate = new Date(dateToUse);
    installDate.setUTCHours(0, 0, 0, 0);

    if (installDate < startDateSaveTotalOrdersTotalRevenue) {
      return null;
    }

    return {
      title: "One month with Snap B2B - tell us what you think!",
      description: `It's been a month since you started using Snap B2B! 🎉 In just 30 days, you've sold ${totalOrders} orders, generating an impressive ${moneyFormat.replace("{{amount}}", totalRevenue + "")} in total revenue. If our app has made a difference, would you take a moment to leave us a review? Your feedback keeps us going!`,
    };
  } else if (daysSinceInstall >= 14 && daysSinceInstall < 16) {
    return {
      title: "Two weeks in - has Snap B2B helped your store?",
      description:
        "Over the past two weeks, Snap B2B has helped you customize pricing and streamline order creation for your customers. If you've found it valuable, could you take a minute to leave us a review? It really helps us grow 🚀",
    };
  } else if (daysSinceInstall >= 7 && daysSinceInstall < 9) {
    return {
      title: "One week in - how are we doing?",
      description:
        "It's been a week since you installed Snap B2B! We hope it's been helpful for your store. If you've had a positive experience, a quick review would mean the world to us 💙",
    };
  } else if (daysSinceInstall >= 3 && daysSinceInstall < 5) {
    return {
      title: "How's your experience with Snap B2B so far?",
      description:
        "You've been using Snap B2B for 3 days! We'd love to hear your thoughts. If you're enjoying the experience, would you mind leaving us a quick review? Your feedback helps us improve ⭐⭐⭐⭐⭐",
    };
  }
  return null;
};

export function ReviewBanner(props: Props) {
  const {
    totalOrders,
    totalRevenue,
    graphqlData: {
      shop: {
        currencyFormats: { moneyFormat },
      },
    },
  } = useLoaderData<any>();

  // Use reinstallDate if available, otherwise use installationDate
  const dateToUse = props.reinstallDate || props.installationDate;

  // - Get the current time (new Date().getTime()) - the installation time (props.installationDate.getTime()).
  // - Divide by (1000 * 60 * 60 * 24) to convert from milliseconds to days.
  // - Use Math.floor() to round down to an integer.
  const daysSinceInstall = useMemo(() => {
    const installDate = new Date(dateToUse);
    installDate.setUTCHours(0, 0, 0, 0);

    const currentDate = new Date();
    currentDate.setUTCHours(0, 0, 0, 0);

    const days = Math.floor(
      (currentDate.getTime() - installDate.getTime()) / (1000 * 60 * 60 * 24),
    );

    return days;
  }, [dateToUse]);

  // Get the banner content corresponding to the number of days install.
  const content = useMemo(
    () =>
      getBannerContent(
        daysSinceInstall,
        totalOrders,
        totalRevenue,
        moneyFormat,
        dateToUse,
      ),
    [daysSinceInstall, totalOrders, totalRevenue, moneyFormat, dateToUse],
  );

  // When either of these conditions is true, the component returns null (nothing is displayed).
  if (props.hasReviewed || !content) {
    return null;
  }

  return (
    <div className="relative group">
      <Card roundedAbove="xs">
        <InlineGrid
          columns={{ xs: "1fr", sm: "3fr 130px" }}
          alignItems="center"
          gap="400"
        >
          <BlockStack gap="400" inlineAlign="start">
            <BlockStack gap="200">
              <Text as="h3" variant="headingSm">
                {content.title}
              </Text>

              <Text as="p" variant="bodyMd">
                {content.description}
              </Text>
            </BlockStack>

            <Button
              variant="primary"
              onClick={() =>
                window.open(
                  "https://apps.shopify.com/snap-b2b-wholesale-pricing#modal-show=WriteReviewModal",
                  "_blank",
                )
              }
            >
              Leave a review
            </Button>
          </BlockStack>

          <img
            className="hidden xs:block"
            src="https://cdn.shopify.com/s/files/1/0584/0954/9901/files/review-banner.svg?v=1742883258"
            alt="review-banner"
            loading="lazy"
          />
        </InlineGrid>
      </Card>

      <button
        className="invisible group-hover:visible absolute top-2 right-2 p-1 bg-[#fff9] text-[#8a8a8a] backdrop-blur rounded-lg hover:text-[#616161] hover:bg-[#f1f1f1] transition-colors duration-500"
        onClick={props.onClose}
      >
        <Icon source={XIcon} tone="inherit" />
      </button>
    </div>
  );
}
