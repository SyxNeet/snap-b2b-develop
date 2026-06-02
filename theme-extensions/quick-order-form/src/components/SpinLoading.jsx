export function SpinLoading({ translations }) {
  return (
    <div className="s2b__block--spin-loading sb2b__tw-flex sb2b__tw-flex-col sb2b__tw-text-center sb2b__tw-gap-[12px] sb2b__tw-p-[30px] sb2b__tw-bg-[#f1f8ff] sb2b__tw-border-[1.8px] sb2b__tw-border-solid sb2b__tw-border-[#b8dff4] sb2b__tw-rounded-[12px] sb2b__tw-shadow-sm">
      <div className="s2b__spin-loading-icon sb2b__tw-relative sb2b__tw-inline-block">
        <div className="sb2b__tw-inline-block sb2b__tw-text-[24px] sb2b__tw-w-[32px] sb2b__tw-h-[32px] sb2b__tw-origin-center">
          <div className="sb2b__block-spin sb2b__tw-inline-block sb2b__tw-text-[24px] sb2b__tw-w-[32px] sb2b__tw-h-[32px]">
            <div
              className="sb2b__block-spin-item sb2b__tw-w-[14px] sb2b__tw-h-[14px] sb2b__tw-rounded-full sb2b__tw-bg-[#1677ff] sb2b__tw-absolute sb2b__tw-scale-75 sb2b__tw-origin-center sb2b__tw-opacity-30 sb2b__tw-top-0"
              style={{
                display: "block",
                insetInlineStart: 0,
                animationDelay: "0s",
              }}
            ></div>
            <div
              className="sb2b__block-spin-item sb2b__tw-w-[14px] sb2b__tw-h-[14px] sb2b__tw-rounded-full sb2b__tw-bg-[#1677ff] sb2b__tw-absolute sb2b__tw-scale-75 sb2b__tw-origin-center sb2b__tw-opacity-30 sb2b__tw-top-0"
              style={{
                display: "block",
                insetInlineEnd: 0,
                animationDelay: "0.4s",
              }}
            ></div>
            <div
              className="sb2b__block-spin-item sb2b__tw-w-[14px] sb2b__tw-h-[14px] sb2b__tw-rounded-full sb2b__tw-bg-[#1677ff] sb2b__tw-absolute sb2b__tw-scale-75 sb2b__tw-origin-center sb2b__tw-opacity-30 sb2b__tw-bottom-0"
              style={{
                display: "block",
                insetInlineEnd: 0,
                animationDelay: "0.8s",
              }}
            ></div>
            <div
              className="sb2b__block-spin-item sb2b__tw-w-[14px] sb2b__tw-h-[14px] sb2b__tw-rounded-full sb2b__tw-bg-[#1677ff] sb2b__tw-absolute sb2b__tw-scale-75 sb2b__tw-origin-center sb2b__tw-opacity-30 sb2b__tw-bottom-0"
              style={{
                display: "block",
                insetInlineStart: 0,
                animationDelay: "1.2s",
              }}
            ></div>
          </div>
        </div>
      </div>

      <p className="s2b__spin-loading-text sb2b__tw-text-[16px] sb2b__tw-text-[#00527C] sb2b__tw-font-[450]">
        {translations?.loading || 'Loading...'}
      </p>
    </div>
  );
}
