import "./assets/quick-order-form.css";
import BlockingTemplate from "./components/BlockingTemplate";
import { SpinLoading } from "./components/SpinLoading";
import { useCustomerSegment } from "./hooks/useCustomerSegment";
import QuickOrderForm from "./QuickOrderForm";

// Helper function to get translated text
const getTranslatedText = (section, field, defaultValue) => {
  try {
    const translationData =
      window.sb2bGlData?.translationData?.b2b_general_translations;
    const currentLanguage = window.sb2bGlData?.currentLanguage || "Default";

    if (!translationData || !translationData.translations) {
      return defaultValue;
    }

    const languageData =
      translationData.translations[currentLanguage] ||
      translationData.translations.Default;
    if (
      !languageData ||
      !languageData[section] ||
      !Array.isArray(languageData[section])
    ) {
      return defaultValue;
    }

    const sectionData = languageData[section][0]; // Get first item (default structure)
    return sectionData?.[field] || defaultValue;
  } catch (error) {
    console.warn("Error getting translated text:", error);
    return defaultValue;
  }
};

function App(props) {
  const { applyToSegmentList, blockingTemplate, updatedAt } =
    props.quickOrderFormConfig;

  const [isRender, loading] = useCustomerSegment({
    segments: applyToSegmentList,
    customerId: window.sb2bGlData?.customer?.id,
    updatedAt,
  });

  return (
    <section className="sb2b__quick-order-form sb2b__quick-order-form-font-family">
      {loading ? (
        <div className="sb2b__tw-w-full sb2b__tw-m-[32px]">
          <SpinLoading />
        </div>
      ) : isRender ? (
        <QuickOrderForm {...props} />
      ) : (
        <BlockingTemplate
          {...(blockingTemplate || {
            titleText: getTranslatedText(
              "quickOrderForm",
              "blockingTitle",
              "We are sorry...!",
            ),
            titleTextColor: "#000000",
            descriptionText: getTranslatedText(
              "quickOrderForm",
              "blockingDescription",
              "The page you are trying to access has restricted access",
            ),
            descriptionTextColor: "#616161",
            backgroundColor: "#FFFFFF",
            backgroundImageUrl: "",
            logoUrl: "",
            backgroundType: "color",
          })}
        />
      )}
    </section>
  );
}

export default App;
