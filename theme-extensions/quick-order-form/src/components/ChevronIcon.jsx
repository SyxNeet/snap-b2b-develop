
export function ChevronIcon({ direction = "down", color = "#4A4A4A", className = "", style = {} }) {
  const rotations = {
    up: "180deg",
    down: "0deg",
    left: "90deg",
    right: "-90deg",
  };

  const rotation = rotations[direction] || "0deg";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={24}
      height={24}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={{
        transform: `rotate(${rotation})`,
        transition: "transform 0.2s ease-in-out",
        ...style,
      }}
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}
