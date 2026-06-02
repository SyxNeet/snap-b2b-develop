import { Bleed, BlockStack, Box, Divider } from "@shopify/polaris";
import NetTermApplyNetTermWithin from "./NetTermApplyNetTermWithin";
import NetTermApplyToCustomers from "./NetTermApplyToCustomers";
import NetTermApplyToProducts from "./NetTermApplyToProducts";
import NetTermCondition from "./NetTermCondition";
import NetTermNamePriority from "./NetTermNamePriority";

type Props = {
  isTranslationMode?: boolean;
  currentLanguageData?: any;
};

const NetTermSettingsTab = ({ isTranslationMode, currentLanguageData }: Props) => {
  return (
    <Box paddingBlockStart="200" paddingInline="200">
      <BlockStack gap="400">
        <NetTermNamePriority isTranslationMode={isTranslationMode} currentLanguageData={currentLanguageData} />

        <Bleed marginInline="400">
          <Divider />
        </Bleed>

        <NetTermApplyToCustomers isTranslationMode={isTranslationMode} currentLanguageData={currentLanguageData} />

        <Bleed marginInline="400">
          <Divider />
        </Bleed>

        <NetTermApplyToProducts isTranslationMode={isTranslationMode} currentLanguageData={currentLanguageData} />

        <Bleed marginInline="400">
          <Divider />
        </Bleed>

        <NetTermCondition isTranslationMode={isTranslationMode} currentLanguageData={currentLanguageData} />

        <Bleed marginInline="400">
          <Divider />
        </Bleed>

        <NetTermApplyNetTermWithin isTranslationMode={isTranslationMode} currentLanguageData={currentLanguageData} />
      </BlockStack>
    </Box>
  );
};

export default NetTermSettingsTab;
