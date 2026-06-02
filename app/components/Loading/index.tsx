import { Flex, Spin } from "antd";
import React from "react";

const Loading = ({ text }: { text: string }) => {
  const [percent, setPercent] = React.useState(-50);
  const timerRef = React.useRef<ReturnType<typeof setTimeout>>();

  React.useEffect(() => {
    timerRef.current = setTimeout(() => {
      setPercent((v) => {
        const nextPercent = v + 5;
        return nextPercent > 150 ? -50 : nextPercent;
      });
    }, 100);
    return () => clearTimeout(timerRef.current);
  }, [percent]);

  const mergedPercent = percent;

  return (
    <div className="absolute top-0 left-0 w-full h-full rounded-lg bg-[#00000013] flex justify-center items-center">
      <div className="flex flex-col gap-3 items-center">
        <Flex align="center" gap="middle">
          <Spin percent={mergedPercent} size="large" />
        </Flex>

        <p className="text-[14px] text-blue-500 font-medium">{text}</p>
      </div>
    </div>
  );
};

export default Loading;
