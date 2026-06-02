import { Button } from "@shopify/polaris";
import { XSmallIcon } from "@shopify/polaris-icons";

export default function TabButton({
  label,
  active,
  onChangeTab,
  onRemoveTab,
  openPopover,
  disabled,
}: {
  label: string;
  active?: boolean;
  index?: number;
  lastIndex?: any;
  onChangeTab: (label: string) => void;
  onRemoveTab?: (label: string) => void;
  openPopover?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      key={label}
      className={`flex flex-nowrap justify-center items-center py-1 px-3 rounded-lg gap-1 ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
      style={{
        color: `${active ? "#4a4a4a" : "#303030"}`,
        background: `${active ? "#00000014" : ""}`,
      }}
      aria-disabled={disabled ? "true" : undefined}
      tabIndex={disabled ? -1 : 0}
      onClick={(e) => {
        if (disabled) {
          e.preventDefault();
          e.stopPropagation();
          return;
        }
        onChangeTab(label);
      }}
    >
      <span className="text-[12px] font-[600] leading-5">{label}</span>
      {onRemoveTab && (
        <Button
          icon={XSmallIcon}
          variant="plain"
          disabled={disabled}
          onClick={() => {
            if (disabled) return;
            onRemoveTab(label);
          }}
        />
      )}
    </button>
  );
}

