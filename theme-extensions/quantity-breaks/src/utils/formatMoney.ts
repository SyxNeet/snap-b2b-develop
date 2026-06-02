export function formatMoney(cents: number, formatString: string): string {
    const placeholderRegex = /{{\s*(\w+)\s*}}/;
  
    /**
     * Formats a number of cents into a currency string using the provided
     * precision, thousands separator, and decimal separator.
     * @param number - The number of cents to format.
     * @param precision - The number of decimal places to include.
     * @param thousands - The character to use as the thousands separator.
     * @param decimal - The character to use as the decimal separator.
     * @returns The formatted currency string.
     */
    function formatWithDelimiters(
      number: number,
      precision: number = 2,
      thousands: string = ",",
      decimal: string = ".",
    ): string {
      if (isNaN(number) || number == null) {
        return "0";
      }
  
      const numString = number.toFixed(precision);
      const parts = numString.split(".");
      const dollars = parts[0].replace(
        /(\d)(?=(\d\d\d)+(?!\d))/g,
        "$1" + thousands,
      );
      const cents = parts[1] ? decimal + parts[1] : "";
      return dollars + cents;
    }
    function escapeHTML(str: string): string {
      const div = document.createElement("div");
      div.innerText = str;
      return div.innerText;
    }
  
    return escapeHTML(
      formatString.replace(placeholderRegex, (match, placeholder) => {
        switch (placeholder) {
          case "amount":
            return formatWithDelimiters(cents, 2);
          case "amount_no_decimals":
            return formatWithDelimiters(cents, 0);
          case "amount_with_comma_separator":
            return formatWithDelimiters(cents, 2, ".", ",");
          case "amount_no_decimals_with_comma_separator":
            return formatWithDelimiters(cents, 0, ".", ",");
          case "amount_with_apostrophe_separator":
            return formatWithDelimiters(cents, 2, "'", ".");
          case "amount_no_decimals_with_space_separator":
            return formatWithDelimiters(cents, 0, " ");
          case "amount_with_space_separator":
            return formatWithDelimiters(cents, 2, " ", ",");
          case "amount_with_period_and_space_separator":
            return formatWithDelimiters(cents, 2, " ", ".");
          default:
            return match;
        }
      }),
    );
  }