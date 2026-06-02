import { useCallback, useEffect, useRef, useState } from "react";

export function useSessionBannersVisible(config: Record<string, string>) {
  // Stable config reference
  const configRef = useRef(config);
  configRef.current = config;

  const [state, setState] = useState(() => {
    if (typeof window === "undefined") {
      return {
        hydrated: false,
        visible: Object.keys(config).reduce(
          (acc, key) => {
            acc[key] = false;
            return acc;
          },
          {} as Record<string, boolean>,
        ),
      };
    }

    const visible: Record<string, boolean> = {};
    Object.entries(config).forEach(([name, key]) => {
      try {
        visible[name] = sessionStorage.getItem(key) !== "true";
      } catch {
        visible[name] = true;
      }
    });

    return { hydrated: false, visible };
  });

  useEffect(() => {
    setState((prev) => ({ ...prev, hydrated: true }));
  }, []);

  // Stable dismiss function
  const dismiss = useCallback((name: string) => {
    const key = configRef.current[name];
    if (!key) return;

    setState((prev) => ({
      ...prev,
      visible: { ...prev.visible, [name]: false },
    }));

    if (typeof window !== "undefined") {
      try {
        sessionStorage.setItem(key, "true");
      } catch (error) {
        console.warn(`Failed to save banner state:`, error);
      }
    }
  }, []);

  const isVisible = useCallback(
    (name: string) => {
      return state.hydrated && (state.visible[name] ?? false);
    },
    [state.hydrated, state.visible],
  );

  return { isVisible, dismiss };
}
