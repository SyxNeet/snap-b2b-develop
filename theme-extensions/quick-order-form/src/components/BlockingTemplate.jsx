import CopyRight from "./Copyright";

export default function BlockingTemplate({
  titleText,
  titleTextColor,
  descriptionText,
  descriptionTextColor,
  backgroundType,
  backgroundColor,
  logoUrl,
  backgroundImageUrl,
}) {
  // HTML processing and cleaning
  const sanitizeContent = (content) => {
    if (!content) return "";
    return content.replace(
      /<(?!\/?(p|br|b|strong|i|em|u|ul|ol|li|a|blockquote)[^>]*>)[^>]*>/g,
      "",
    );
  };
  // handling the assignment of content to the DOM
  const handleRichTextRef = (el, content) => {
    if (el) {
      el.innerHTML = sanitizeContent(content);
    }
  };

  return (
    <div
      className="sb2b__blocking-template sb2b__tw-max-w-[625px] md:sb2b__tw-max-w-[650px] sb2b__tw-w-full sb2b__tw-mx-[32px] sb2b__tw-my-[32px] sb2b__tw-m-auto sb2b__tw-flex sb2b__tw-flex-col sb2b__tw-gap-[8px] sb2b__tw-p-[16px] sb2b__tw-justify-center sb2b__tw-items-center sb2b__tw-rounded-[12px] sb2b__tw-transition-all sb2b__tw-duration-300"
      style={{
        background:
          backgroundType === "color"
            ? backgroundColor
            : `center / cover no-repeat url(${backgroundImageUrl})`,
      }}
    >
      <div className="sb2b__blocking-template-content sb2b__tw-min-h-[240px] xs:sb2b__tw-min-h-[280px] sb2b__tw-transition-all sb2b__tw-duration-300 sb2b__tw-flex sb2b__tw-justify-center sb2b__tw-items-center sb2b__tw-gap-[16px]">
        {logoUrl && (
          <div className="sb2b__blocking-template-block-img sb2b__tw-max-w-[80px] sb2b__tw-max-h-[80px] md:sb2b__tw-max-w-[90px] md:sb2b__tw-max-h-[90px] sb2b__tw-transition-all sb2b__tw-duration-300">
            <img
              className="sb2b__blocking-template-img sb2b__tw-w-full sb2b__tw-h-full sb2b__tw-object-cover sb2b__tw-object-center"
              alt="Lock icon"
              src={logoUrl}
            />
          </div>
        )}

        <div className="sb2b__blocking-template-block-text sb2b__tw-max-w-[214px] md:sb2b__tw-max-w-[260px] sb2b__tw-transition-all sb2b__tw-duration-300 sb2b__tw-flex sb2b__tw-flex-col sb2b__tw-gap-[12px] sb2b__tw-items-center sb2b__tw-justify-center">
          <div
            className="sb2b__blocking-template-title sb2b__tw-text-[20px] md:sb2b__tw-text-[24px] sb2b__tw-transition-all sb2b__tw-duration-300 sb2b__tw-leading-[24px] sb2b__tw-p-0 sb2b__tw-m-0 sb2b__tw-text-center"
            style={{ color: titleTextColor }}
            ref={(el) => handleRichTextRef(el, titleText)}
          />
          <div
            className="sb2b__blocking-template-description sb2b__tw-text-[12px] md:sb2b__tw-text-[16px] sb2b__tw-duration-300 sb2b__tw-transition-all sb2b__tw-leading-[20px] sb2b__tw-text-center"
            style={{ color: descriptionTextColor }}
            ref={(el) => handleRichTextRef(el, descriptionText)}
          />
        </div>
      </div>

      <CopyRight />
    </div>
  );
}
