import React from "react";

interface DropdownIconProps {
  className?: string;
}

const DropdownIcon: React.FC<DropdownIconProps> = ({ className = "" }) => {
  return (
    <svg
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      width="10"
      height="10"
      viewBox="0 0 10 10"
      fill="none"
    >
      <path
        d="M8.57157 3.39282L5.253 6.71139C5.21982 6.74465 5.18041 6.77104 5.13702 6.78905C5.09363 6.80705 5.04712 6.81632 5.00014 6.81632C4.95316 6.81632 4.90665 6.80705 4.86326 6.78905C4.81987 6.77104 4.78046 6.74465 4.74728 6.71139L1.42871 3.39282"
        stroke="#707070"
        strokeWidth="1.07143"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export default DropdownIcon;
