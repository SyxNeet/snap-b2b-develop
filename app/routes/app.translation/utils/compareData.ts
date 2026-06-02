export function deepEqual(a: any, b: any, excludeKeys: string[] = ["isDifferent"]): boolean {
  if (a === b) return true;

  if (typeof a !== "object" || typeof b !== "object" || a == null || b == null) {
    return false;
  }

  // Handle arrays
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!deepEqual(a[i], b[i], excludeKeys)) return false;
    }
    return true;
  }

  // Handle objects
  const keysA = Object.keys(a).filter((key) => !excludeKeys.includes(key));
  const keysB = Object.keys(b).filter((key) => !excludeKeys.includes(key));

  if (keysA.length !== keysB.length) return false;

  for (let key of keysA) {
    if (!keysB.includes(key) || !deepEqual(a[key], b[key], excludeKeys)) {
      return false;
    }
  }
  return true;
}
