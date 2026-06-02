interface MarkDoneButtonProps {
  isDone: boolean;
}

export function MarkDoneButton({ isDone }: MarkDoneButtonProps) {
  return (
    <button disabled>
      {isDone ? (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
        >
          <circle cx="10" cy="10" r="10" fill="#29845A" />
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M14.0303 7.21967C14.3232 7.51256 14.3232 7.98744 14.0303 8.28033L9.53033 12.7803C9.23744 13.0732 8.76256 13.0732 8.46967 12.7803L6.21967 10.5303C5.92678 10.2374 5.92678 9.76256 6.21967 9.46967C6.51256 9.17678 6.98744 9.17678 7.28033 9.46967L9 11.1893L12.9697 7.21967C13.2626 6.92678 13.7374 6.92678 14.0303 7.21967Z"
            fill="white"
          />
        </svg>
      ) : (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
        >
          <circle
            cx="10"
            cy="10"
            r="9"
            fill="#29845A"
            fillOpacity="0.1"
            stroke="#29845A"
            strokeWidth="2"
            strokeDasharray="4 4"
          />
        </svg>
      )}
    </button>
  );
}
