import { Box, InlineStack, Text, ProgressBar } from "@shopify/polaris";
import { CheckIcon } from "@shopify/polaris-icons";

interface Step {
  number: number;
  label: string;
}

const STEPS: Step[] = [
  { number: 1, label: "Upload" },
  { number: 2, label: "Map Data" },
  { number: 3, label: "Preview & Import" },
  { number: 4, label: "Completed" },
];

interface ImportProgressBarProps {
  currentStep: number;
}

export function ImportProgressBar({ currentStep }: ImportProgressBarProps) {
  const isLastStep = currentStep === STEPS.length;
  const progress = isLastStep ? 100 : ((currentStep - 1) / STEPS.length) * 100;

  return (
    <Box paddingBlockEnd="200">
      <Box paddingBlockEnd="400">
        <InlineStack align="space-between" blockAlign="center">
          <Text as="h2" variant="headingMd">
            Step {currentStep}: {STEPS[currentStep - 1]?.label}
          </Text>
          <Text as="p" variant="bodyMd" tone="subdued">
            Step {currentStep} of {STEPS.length}
          </Text>
        </InlineStack>
      </Box>

      <Box paddingBlockEnd="300">
        <ProgressBar progress={progress} size="small" tone="success" />
      </Box>

      <InlineStack gap="100" align="space-between">
        {STEPS.map((step) => (
          <InlineStack key={step.number} gap="100" blockAlign="center">
            {step.number < currentStep || (step.number === currentStep && currentStep === STEPS.length) ? (
              <div
                style={{
                  width: "16px",
                  height: "16px",
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  border: "1px solid #008060",
                }}
              >
                <CheckIcon />
              </div>
            ) : null}
            <Text
              as="span"
              variant="bodySm"
              fontWeight={step.number === currentStep ? "semibold" : "regular"}
              tone={
                step.number < currentStep || (step.number === currentStep && currentStep === STEPS.length)
                  ? "success"
                  : step.number === currentStep
                    ? undefined
                    : "subdued"
              }
            >
              {step.label}
            </Text>
          </InlineStack>
        ))}
      </InlineStack>
    </Box>
  );
}
