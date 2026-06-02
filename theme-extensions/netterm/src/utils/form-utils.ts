/**
 * Utility functions for form components
 */

/**
 * Get CSS width class based on column width configuration
 * @param columnWidth - Column width configuration ("33", "50", or any other value)
 * @returns CSS class string for width
 */
export const getWidthClass = (columnWidth?: string): string => {
  switch (columnWidth) {
    case "33":
      return "w2-w-[calc(33.33%-11px)]";
    case "50":
      return "w2-w-[calc(50%-8px)]";
    default:
      return "w2-w-full";
  }
};

/**
 * Get base form field container classes
 * @param columnWidth - Column width configuration
 * @returns CSS class string for form field container
 */
export const getFormFieldContainerClasses = (columnWidth?: string): string => {
  return `${getWidthClass(columnWidth)} w2-flex w2-flex-col w2-gap-[8px]`;
};

/**
 * Get form field container classes with specific element type class
 * @param elementType - The type of form element (e.g., "text-response", "checkbox", etc.)
 * @param columnWidth - Column width configuration
 * @returns CSS class string for form field container with element type class
 */
export const getFormFieldContainerClassesWithType = (
  elementType: string,
  columnWidth?: string,
): string => {
  return `sb2b__netterm-${elementType} ${getFormFieldContainerClasses(columnWidth)}`;
};
