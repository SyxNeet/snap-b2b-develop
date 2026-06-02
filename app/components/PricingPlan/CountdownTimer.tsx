import { useEffect, useState } from "react";

interface CountdownTimerProps {
  endDate: Date | string;
  onComplete?: () => void;
}

export default function CountdownTimer({
  endDate,
  onComplete,
}: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });

  useEffect(() => {
    const targetDate = new Date(endDate).getTime();

    const calculateTimeLeft = () => {
      const now = new Date().getTime();
      const difference = targetDate - now;

      if (difference <= 0) {
        // Timer completed
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        if (onComplete) {
          onComplete();
        }
        return;
      }

      // Calculate time units
      const days = Math.floor(difference / (1000 * 60 * 60 * 24));
      const hours = Math.floor(
        (difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60),
      );
      const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((difference % (1000 * 60)) / 1000);

      setTimeLeft({ days, hours, minutes, seconds });
    };

    // Initial calculation
    calculateTimeLeft();

    // Update every second
    const timer = setInterval(calculateTimeLeft, 1000);

    // Cleanup on unmount
    return () => clearInterval(timer);
  }, [endDate, onComplete]);

  // Format numbers to always have two digits
  const formatNumber = (num: number) => (num < 10 ? `0${num}` : num);

  return (
    <div className="flex flex-wrap w-full justify-center gap-[4px] text-[12px] font-[550] leading-[20px] text-[#ffffff] p-[10px]">
      <p className="font-[550]">Special offer ends in</p>
      <p className="font-[650]">
        {formatNumber(timeLeft.days)}d:{formatNumber(timeLeft.hours)}h:
        {formatNumber(timeLeft.minutes)}m:{formatNumber(timeLeft.seconds)}s
      </p>
    </div>
  );
}
