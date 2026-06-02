import React, { useEffect, useState } from "react";

interface IProps {
  switchWidth?: number;
  switchHeight?: number;
  handleDiameter?: number;
  switchOffset?: number;
  containerCheckedColor?: string;
  containerUncheckedColor?: string;
  handleCheckedColor?: string;
  handleUncheckedColor?: string;
  handleUncheckDropShadow?: string;
  checked: boolean;
  onChange: any;
  disabled?: boolean;
}

export function Switch({
  containerCheckedColor = "#29845A29",
  containerUncheckedColor = "#EBEBEB",
  handleCheckedColor = "#29845A",
  handleUncheckedColor = "#FFFFFF",
  handleUncheckDropShadow = "drop-shadow(0px 1px 1px rgba(0, 0, 0, 0.16)) drop-shadow(0px 3px 8px rgba(0, 0, 0, 0.15))",
  switchWidth = 34,
  switchHeight = 14,
  handleDiameter = 20,
  switchOffset = -5,
  checked,
  onChange,
  disabled = false,
}: IProps) {
  const [localChecked, setLocalChecked] = useState(checked);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    setLocalChecked(checked);
    setLoading(false);
  }, [checked]);

  return (
    <div
      style={{
        width: switchWidth,
        height: switchHeight,
        borderRadius: handleDiameter,
        background: checked ? containerCheckedColor : containerUncheckedColor,
      }}
      onClick={() => {
        setLocalChecked(!localChecked);
        setLoading(true);
        onChange(!checked);
      }}
      className={`relative cursor-pointer m-[5px] ${loading || disabled ? "pointer-events-none opacity-50" : "pointer-events-auto"}`}
    >
      <div
        style={{
          zIndex: "2",
          background: checked ? handleCheckedColor : handleUncheckedColor,
          height: handleDiameter,
          width: handleDiameter,
          left: localChecked
            ? switchWidth - handleDiameter - switchOffset
            : switchOffset,
          filter: handleUncheckDropShadow,
        }}
        className="rounded-full absolute transition-['left'] duration-300 top-1/2 transform -translate-y-1/2 overflow-visible"
      ></div>
    </div>
  );
}

export default Switch;
