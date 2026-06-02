import styles from "./knob.module.css";

interface KnobProps {
  /** The aria-label for the knob */
  ariaLabel: string;
  /** Whether the knob is selected or not */
  selected: boolean;
  /** The function to call when the knob is clicked */
  onClick: () => void;
  /** Whether the knob is disabled */
  disabled?: boolean;
}

/**
 * Knob component
 * @returns The rendered Knob component
 */
export const Knob: React.FC<KnobProps> = ({ ariaLabel, selected, onClick, disabled = false }) => {
  return (
    <button
      id="switch-bundle-product"
      className={`${styles.track} ${selected && styles.track_on} ${disabled && styles.disabled}`}
      aria-label={ariaLabel}
      role="switch"
      type="button"
      aria-checked={selected}
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
    >
      <div className={`${styles.knob} ${selected && styles.knob_on}`}></div>
    </button>
  );
};
