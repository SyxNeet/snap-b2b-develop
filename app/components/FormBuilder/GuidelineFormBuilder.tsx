import { Button, Icon, InlineStack, Text } from "@shopify/polaris";
import { XIcon } from "@shopify/polaris-icons";
import {
  Fragment,
  memo,
  useCallback,
  useEffect,
  useState,
  useRef,
} from "react";
import { cn } from "~/lib/utils";

interface TooltipProps {
  content: string;
  imageURL?: string;
  positionArrow: "left" | "right";
  targetId: string;
}

interface TooltipContentProps {
  active: boolean;
  content: string;
  imageURL?: string;
}

interface IProps {
  selectedTab: {
    value: number;
    onChange: (index: number) => void;
  };
  onGuidelineChange: (isShowing: boolean) => void;
  isFirstForm?: boolean;
}

const STORAGE_KEY = "form-builder-guide-shown";

const TARGET_TO_PANEL = {
  "tab-question": 0,
  "tab-customs": 1,
  "tab-right-panel": 1,
  "tab-settings": 2,
} as const;

const tooltipSteps: TooltipProps[] = [
  {
    content:
      "Click and hold any question from the left panel, then drag it to the form on the right side and drop it in place.",
    imageURL:
      "https://cdn.shopify.com/s/files/1/0584/0954/9901/files/Frame-Vertor-Guideline-Question-Tab.svg?v=1744690095",
    positionArrow: "left",
    targetId: "tab-question",
  },
  {
    content:
      "Duplicate, delete or drag the question up or down to move it to the position you want",
    imageURL:
      "https://cdn.shopify.com/s/files/1/0584/0954/9901/files/Frame-Vertor-Guideline-Right-Panel-Tab.svg?v=1744690095",
    positionArrow: "right",
    targetId: "tab-right-panel",
  },
  {
    content:
      "Click on any question in the form preview and edit its property in the left panel",
    imageURL:
      "https://cdn.shopify.com/s/files/1/0584/0954/9901/files/Frame-Vertor-Guideline-Custom-Tab.svg?v=1744736539",
    positionArrow: "left",
    targetId: "tab-customs",
  },
  {
    content: "General settings",
    positionArrow: "left",
    targetId: "tab-settings",
  },
  {
    content: "Setup Form name that showing on your website",
    positionArrow: "right",
    targetId: "tab-setup-form-name",
  },
  {
    content: "Setup Conditional rules (optional)",
    positionArrow: "right",
    targetId: "tab-conditional-rules",
  },
];

// dangerouslySetInnerHTML prop: used to inject dynamic HTML code into the component. Here it is used to inject CSS styles.
// Ex: <style dangerouslySetInnerHTML = {{ __html : `CSS styles` }} />
const GuidelineStyles = memo(({ positionArrow }: { positionArrow: string }) => (
  <style
    dangerouslySetInnerHTML={{
      __html: `
      .maskGuidelineRegistrationForm {
        display: block;
        box-sizing: content-box;
        position: fixed;
        z-index: 30;
        border-radius: 8px;
        opacity: 1;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        box-shadow: rgba(33, 33, 33, 0.5) 0px 0px 0px 5000px;
      }

      .guidelineRegistrationFormBody::after {
        content: "";
        z-index: 1;
        display: block;
        overflow: hidden;
        position: absolute;
        top: 50%;
        transform: translate(-50%, -50%);
        left: ${positionArrow === "left" ? "-6px" : "unset"};
        right: ${positionArrow === "right" ? "-19px" : "unset"};
        border: 7px solid;
        border-color: transparent ${positionArrow === "left" ? "#ffffff" : "transparent"} transparent ${positionArrow === "right" ? "#ffffff" : "transparent"};
      }
    `,
    }}
  />
));
GuidelineStyles.displayName = "GuidelineStyles";

const TooltipContent = memo(
  ({ active, content, imageURL }: TooltipContentProps) => {
    if (!active) return null;

    return (
      <div
        className="guidelineRegistrationFormContent flex flex-col gap-3 w-full"
        tabIndex={-1} // Disallow focus on this element.
      >
        {imageURL && (
          <div className="max-w-[278px] min-h-[50px]">
            <img
              loading="lazy"
              className="w-full h-full object-cover object-center"
              src={imageURL}
              alt="TooltipImage"
            />
          </div>
        )}
        <Text as="p" variant="bodyMd">
          {content}
        </Text>
      </div>
    );
  },
);
// Set a display name for the component (useful for React DevTools)
TooltipContent.displayName = "TooltipContent";

// Add screen width check
const useScreenWidth = () => {
  const [width, setWidth] = useState(
    typeof window !== "undefined" ? window.innerWidth : 775,
  );

  useEffect(() => {
    const handleResize = () => setWidth(window.innerWidth);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return width;
};

// function Calculate the size and position of an element on a web page. element.getBoundingClientRect(): Get information about the size and position of an element.
const getElementDimensions = (elementId: string) => {
  if (typeof document === "undefined") return null;

  const element = document.querySelector(`[data-guideline="${elementId}"]`);
  if (!element) {
    console.warn(`Element with data-guideline="${elementId}" not found`);
    return null;
  }

  const rect = element.getBoundingClientRect();
  const scrollTop = window.scrollY || document.documentElement.scrollTop;
  const scrollLeft = window.scrollX || document.documentElement.scrollLeft;

  // Round values for better performance and prevent sub-pixel rendering
  return {
    width: Math.round(rect.width),
    height: Math.round(rect.height),
    translateX: Math.round(rect.left + scrollLeft),
    translateY: Math.round(rect.top + scrollTop),
  };
};

export function GuidelineFormBuilder({
  selectedTab,
  onGuidelineChange,
  isFirstForm,
}: IProps) {
  const screenWidth = useScreenWidth();
  const tooltipRef = useRef<HTMLDivElement>(null);
  const resizeTimeoutRef = useRef<number>();
  const previousScreenWidthRef = useRef(screenWidth);
  const [dimensions, setDimensions] =
    useState<ReturnType<typeof getElementDimensions>>(null);
  const [isComponentsLoaded, setIsComponentsLoaded] = useState(false);
  const [isShowGuideline, setIsShowGuideline] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);

  // For new users who have never created a form -> isShowGuideline, For old users who have created a form then !isShowGuideline, if you delete all forms, recreate from scratch -> isShowGuideline
  useEffect(() => {
    // Wait for components to load, show guideline.
    const timer = setTimeout(() => {
      setIsComponentsLoaded(true);
      try {
        if (isFirstForm) return;
        const shown = localStorage.getItem(STORAGE_KEY);
        // Only show guideline if screen is wide enough
        setIsShowGuideline(screenWidth >= 775 && shown !== "true");
      } catch {
        setIsShowGuideline(screenWidth >= 775);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [isFirstForm, screenWidth]);

  // Screen width change effect
  useEffect(() => {
    if (screenWidth < 775) {
      setIsShowGuideline(false);
    } else if (screenWidth >= 775 && previousScreenWidthRef.current < 775) {
      try {
        if (isFirstForm) return;
        const shown = localStorage.getItem(STORAGE_KEY);
        setIsShowGuideline(shown !== "true");
      } catch {
        setIsShowGuideline(true);
      }
    }
    previousScreenWidthRef.current = screenWidth;
  }, [screenWidth, isFirstForm]);

  const updatePanelFromStep = useCallback(
    (stepIndex: number) => {
      const targetId = tooltipSteps[stepIndex].targetId;
      const panelIndex =
        TARGET_TO_PANEL[targetId as keyof typeof TARGET_TO_PANEL];
      if (panelIndex !== undefined) {
        selectedTab.onChange(panelIndex);
      }
    },
    [selectedTab],
  );

  const updateZIndex = useCallback((z: boolean) => {
    const rightPanel = document.querySelector(
      '[data-guideline="tab-right-panel"]',
    );
    const leftPanel = document.querySelector(
      '[data-guideline="tab-left-panel"]',
    );
    if (rightPanel || leftPanel) {
      (rightPanel as HTMLElement).style.zIndex = z ? "0" : "auto";
      (leftPanel as HTMLElement).style.zIndex = z ? "0" : "auto";
    }
  }, []);

  const updateDimensions = useCallback((stepIndex: number) => {
    const newDimensions = getElementDimensions(
      tooltipSteps[stepIndex].targetId,
    );
    setDimensions(newDimensions);
  }, []);

  const handleResize = useCallback(() => {
    if (resizeTimeoutRef.current) {
      cancelAnimationFrame(resizeTimeoutRef.current);
    }
    resizeTimeoutRef.current = requestAnimationFrame(() => {
      updateDimensions(currentStep);
    });
  }, [currentStep, updateDimensions]);

  const finishGuide = useCallback(() => {
    setCurrentStep(0);
    selectedTab.onChange(0);
    setIsShowGuideline(false);
    try {
      localStorage.setItem(STORAGE_KEY, "true");
    } catch (error) {
      console.warn("Failed to finish guide state");
    }
  }, [selectedTab]);

  const handleNext = useCallback(() => {
    if (currentStep < tooltipSteps.length - 1) {
      const nextStep = currentStep + 1;
      setCurrentStep(nextStep);
      updatePanelFromStep(nextStep);
      updateDimensions(nextStep);
    } else {
      finishGuide();
    }
  }, [
    currentStep,
    tooltipSteps.length,
    updatePanelFromStep,
    finishGuide,
    updateDimensions,
  ]);

  const handleBack = useCallback(() => {
    if (currentStep > 0) {
      const prevStep = currentStep - 1;
      setCurrentStep(prevStep);
      updatePanelFromStep(prevStep);
      updateDimensions(prevStep);
    }
  }, [currentStep, updatePanelFromStep, updateDimensions]);

  useEffect(() => {
    if (!isShowGuideline) {
      if (resizeTimeoutRef.current) {
        cancelAnimationFrame(resizeTimeoutRef.current);
      }
      updateZIndex(false);
      document.body.style.overflow = "auto";
      document.body.style.pointerEvents = "auto";
      onGuidelineChange(false);
      return;
    }

    updateZIndex(true);
    updateDimensions(currentStep);

    window.addEventListener("resize", handleResize, {
      passive: true,
    });
    window.addEventListener("scroll", handleResize, {
      passive: true,
    });

    // Lock body scroll and pointer events
    document.body.style.overflow = "hidden";
    document.body.style.pointerEvents = "none";
    onGuidelineChange(true);

    return () => {
      if (resizeTimeoutRef.current) {
        cancelAnimationFrame(resizeTimeoutRef.current);
      }
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("scroll", handleResize);
      document.body.style.overflow = "auto";
      document.body.style.pointerEvents = "auto";
      updateZIndex(false);
      onGuidelineChange(false);
    };
  }, [
    isShowGuideline,
    currentStep,
    updateZIndex,
    updateDimensions,
    onGuidelineChange,
    handleResize,
  ]);

  if (!isShowGuideline || !isComponentsLoaded || screenWidth < 775) return null;

  return (
    <Fragment>
      <GuidelineStyles
        positionArrow={tooltipSteps[currentStep].positionArrow}
      />
      <div
        className="containerGuidelineRegistrationForm fixed inset-0"
        ref={tooltipRef}
        tabIndex={-1}
        style={{ pointerEvents: "all" }}
      >
        <div
          tabIndex={-1}
          className="maskGuidelineRegistrationForm overflow-hidden visible transition-transform duration-300"
          style={{
            width: dimensions?.width ? `${dimensions?.width + 20}px` : "auto",
            height: dimensions?.height
              ? tooltipSteps[currentStep].positionArrow === "left"
                ? `${dimensions?.height + 64}px`
                : `${dimensions?.height + 18}px`
              : "auto",
            transform: `translate3d(${(dimensions?.translateX || 0) - 5}px, ${tooltipSteps[currentStep].positionArrow === "left" ? (dimensions?.translateY || 0) - 54 : (dimensions?.translateY || 0) - 10}px, 0)`,
            position: "fixed",
            top: 0,
            left: 0,
            margin: 0,
          }}
        />
        <div
          className={cn(
            "guidelineRegistrationFormBody fixed backdrop-blur-[10px] flex flex-col gap-3 w-full justify-start p-4 rounded-xl bg-white shadow-md z-50 text-left max-w-[215px] xs:min-w-[318px]",
            {
              "visible transition-all duration-300": isShowGuideline,
              invisible: !isShowGuideline,
            },
          )}
          style={{
            top: dimensions?.translateY || 0,
            left:
              tooltipSteps[currentStep].positionArrow === "left"
                ? (dimensions?.translateX || 0) + (dimensions?.width || 0) + 35
                : (dimensions?.translateX || 0) - 340,
            transform: "none",
          }}
        >
          <TooltipContent
            active={isShowGuideline}
            content={tooltipSteps[currentStep].content}
            imageURL={tooltipSteps[currentStep].imageURL}
          />

          <InlineStack gap="200" align="space-between">
            <Button
              variant="secondary"
              disabled={currentStep === 0}
              onClick={handleBack}
            >
              Back
            </Button>
            <Button variant="primary" onClick={handleNext}>
              {currentStep === tooltipSteps.length - 1 ? "Finish" : "Next"}
            </Button>
          </InlineStack>

          <div className="flex absolute top-[4px] right-[4px]">
            <Button
              variant="plain"
              icon={<Icon source={XIcon} />}
              onClick={finishGuide}
            />
          </div>
        </div>
      </div>
    </Fragment>
  );
}
