import React from "react";

interface NetTermFormHeaderProps {
  title: string;
}

const NetTermFormHeader: React.FC<NetTermFormHeaderProps> = ({ title }) => {
  return (
    <div className="sb2b__netterm-form-header w2-flex w2-items-center w2-justify-between">
      <span className="sb2b__netterm-form-header-title w2-text-[20px] w2-font-[550] w2-text-[#303030] w2-text-left w2-text-balance w2-w-full">
        {title}
      </span>
    </div>
  );
};

export default NetTermFormHeader;
