import { useLocation, useNavigate } from "@remix-run/react";
import { Box, Button, ButtonGroup, Text, Tooltip } from "@shopify/polaris";
import { XSmallIcon } from "@shopify/polaris-icons";
import { useEffect, useState } from "react";
import styles from "~/styles/guide-install-pricing.module.css";

interface GuideInstallPricingProps {
  setIsRenderModal: (isRenderModal: boolean) => void;
}

export function GuideInstallPricing({
  setIsRenderModal,
}: GuideInstallPricingProps) {
  const handleShowInstallModal = () => {
    setIsRenderModal(true);
  };
  const [show, setShow] = useState(false);
  const navigate = useNavigate();
  const { state } = useLocation();
  useEffect(() => {
    if (state?.showGuide) setShow(true);
  }, [state?.showGuide]);

  return (
    <div className="relative inline-block">
      <div
        className={`${styles.maskGuideInstallPricing} md:w-[115px] xs:h-[40px] w-[113px] h-[40px] cursor-pointer ${show ? "visible -translate-x-[2%] -translate-y-[50%] transition-transform duration-300" : "invisible translate-x-[50%] -translate-y-[50%]"}`}
        onClick={() => {
          handleShowInstallModal();
          setShow(false);
        }}
      ></div>

      <ButtonGroup noWrap>
        <Button
          onClick={() => navigate("/app/price/setting/combinations")}
          variant="secondary"
        >
          Combinations
        </Button>

        <Tooltip content="Only for price list campaign">
          <Button
            onClick={() => {
              navigate("/app/price/import");
            }}
            variant="secondary"
          >
            Import
          </Button>
        </Tooltip>

        <Button variant="secondary" onClick={handleShowInstallModal}>
          Install pricing
        </Button>
      </ButtonGroup>

      <div
        className={`${styles.guideInstallContent} flex justify-start gap-2 p-2 rounded-lg bg-white shadow-md text-balance z-50 text-left w-[175px] -translate-x-[30%] translate-y-[35%] xs:w-[290px] xs:-translate-x-[31%] xs:translate-y-[60%] ${show ? "visible opacity-100 transition-all duration-500" : "invisible opacity-0"} `}
      >
        <Text as="p" variant="bodyMd">
          Make sure to install the code for your new pricing to show for B2B
          customers
        </Text>
        <Box>
          <Button
            icon={XSmallIcon}
            variant="plain"
            onClick={() => {
              setShow(false);
            }}
          />
        </Box>
      </div>
    </div>
  );
}
