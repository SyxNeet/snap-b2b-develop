import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Debounce utility function
export function debounce<T extends (...args: any[]) => void>(
  func: T,
  wait: number,
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

export const compareObject = (
  oldObj: { [key: string]: any },
  newObj: { [key: string]: any },
) => {
  const keysA = Object.keys(oldObj);
  const keysB = Object.keys(newObj);

  // So sánh số lượng key
  if (keysA.length !== keysB.length) return false;
  for (const [k, v] of Object.entries(oldObj)) {
    if (!(k in newObj)) return false;
    if (typeof v !== typeof newObj?.[k]) return false;
    try {
      if (!(k in newObj)) return false;
      if (typeof v !== typeof newObj?.[k]) return false;

      if (typeof v === "object") {
        if (v instanceof Date) {
          if (
            newObj[k] instanceof Date ||
            v.getTime() !== newObj[k].getTime()
          ) {
            return false;
          }
        } else if (v === null) {
          if (newObj[k] !== null) return false;
        } else if (v === undefined) {
          if (newObj[k] !== undefined) return false;
        } else {
          if (Array.isArray(v) && v.length !== newObj[k]?.length) return false;

          if (!compareObject(v, newObj[k])) return false;
        }
      } else {
        if (v !== newObj?.[k]) return false;
      }
    } catch (e) {
      console.log(k, v, oldObj);
    }
  }

  return true;
};
