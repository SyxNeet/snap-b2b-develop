export default function CopyRight() {
  return (
    <>
      {window.sb2bGlData.enableCopyright && (
        <div
          className="sb2b__copyright sb2b__tw-inline-flex sb2b__tw-w-fit sb2b__tw-text-[14px] sb2b__tw-leading-[16px] sb2b__tw-text-[#616161] sb2b__tw-font-[400] sb2b__tw-mt-[8px] hover:sb2b__tw-underline hover:sb2b__tw-cursor-pointer"
          onClick={() => window.open("https://wizzcommerce.io/", "_blank")}
        >
          © WizzCommerce
        </div>
      )}
    </>
  );
}
