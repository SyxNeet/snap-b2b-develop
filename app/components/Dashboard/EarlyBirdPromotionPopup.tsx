import { Modal, TitleBar } from "@shopify/app-bridge-react";
import { BlockStack, Box, Divider, Text } from "@shopify/polaris";
import { useNavigate } from "@remix-run/react";
import { useEffect, useState } from "react";

interface Props {
  isVisible: boolean;
  onClose: () => void;
}

export function EarlyBirdPromotionPopup(props: Props) {
  const navigate = useNavigate();

  const [navigated, setNavigated] = useState(false);

  const handleClaimOffer = () => {
    navigate("/app/app-plan");
    setNavigated(true);
  };

  useEffect(() => {
    if (navigated) {
      props.onClose();
    }
  }, [navigated, props]);

  return (
    <Modal
      id="early-bird-promotion-popup"
      open={props.isVisible}
      onHide={props.onClose}
    >
      <Box padding="300">
        <BlockStack gap="400">
          <div className="flex max-w-full relative rounded-[8px] overflow-hidden @container/EarlyBirdBanner">
            <img
              className="absolute top-[0] left-[36%] w-[20%] h-[35%] @[425px]:EarlyBirdBanner:w-fit @[425px]:EarlyBirdBanner:h-fit"
              src="https://cdn.shopify.com/s/files/1/0584/0954/9901/files/RectangleEarlyBirdTop.png?v=1750868759"
              alt="Rectangle Early Bird Top"
            />
            <img
              className="w-full h-full min-h-[70px] object-cover object-center @[375px]:EarlyBirdBanner:min-h-[103px]"
              src="https://cdn.shopify.com/s/files/1/0584/0954/9901/files/BannerEarlyBirdSnapB2B.svg?v=1750869379"
              alt="Early Bird Banner Popup"
            />
            <img
              className="absolute bottom-0 left-0 w-[20%] h-[35%] @[425px]:EarlyBirdBanner:w-fit @[425px]:EarlyBirdBanner:h-fit"
              src="https://cdn.shopify.com/s/files/1/0584/0954/9901/files/RectangleEarlyBirdBottom.png?v=1750868759"
              alt="Rectangle Early Bird Bottom"
            />
          </div>

          <BlockStack gap="200">
            <Text as="p" variant="bodyMd">
              Yep, it's happening. <b>BUT</b>... you, my friend, are an early
              bird, and we take care of our own 🐣💛
            </Text>

            <Divider />

            <Text as="p" variant="bodyMd">
              As a huge thank you, we are offering these limited deals just for
              you:
            </Text>

            <Text as="p" variant="bodyMd">
              🔥 <b>Full access to all up-to-date premium features</b> in new
              versions (no limits)
            </Text>

            <Text as="p" variant="bodyMd">
              🔥 <b>50% OFF YEARLY PLAN</b> (you can pay 50% off monthly) after
              your 1-month trial ends
            </Text>

            <Text as="p" variant="bodyMd">
              This offer is exclusively for our valued early users who helped
              shape <b>Snap B2B</b>. Thank you for being part of our journey!
            </Text>
          </BlockStack>
        </BlockStack>
      </Box>

      <TitleBar title="Snap B2B is now offering you a paid plan">
        <button variant="primary" onClick={handleClaimOffer}>
          Claim Your Offer
        </button>
        <button onClick={props.onClose}>Maybe Later</button>
      </TitleBar>
    </Modal>
  );
}
