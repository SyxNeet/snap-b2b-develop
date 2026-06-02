# Quantity Breaks Table Component

A React component built with Tailwind CSS for displaying quantity break pricing tables in Shopify B2B stores.

## Features

- Responsive table design matching Figma specifications
- Tailwind CSS for styling with custom design system colors
- TypeScript support for type safety
- Mobile-friendly responsive design
- Fixed 14px font size for consistent readability across all devices
- Configurable currency formatting
- Sample data included for testing

## Project Structure

```
quantity-breaks/
├── src/
│   ├── components/
│   │   ├── QuantityBreaksTable.tsx  # Main table component
│   │   └── TableRow.tsx             # Individual table row component
│   ├── styles/
│   │   └── quantity-breaks.css      # Tailwind CSS styles
│   ├── types.ts                     # TypeScript type definitions
│   ├── global.d.ts                  # Global type declarations
│   └── index.tsx                    # Main entry point
├── package.json
├── vite.config.js
├── tsconfig.json
├── tailwind.config.js
├── postcss.config.js
└── README.md
```

## Installation

1. Navigate to the project directory:
   ```bash
   cd theme-extensions/quantity-breaks
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

## Development

To build the component for development:
```bash
npm run dev
```

To build for production:
```bash
npm run build
```

## Usage

The component is automatically initialized when the liquid template loads. It looks for a container with ID `quantity-breaks-container` and renders the table component there.

The liquid template loads the following assets:
- `quantity-break.css` - Tailwind CSS styles with qb- prefix
- `quantity-breaks-react.js` - React component bundle

### Data Structure

The component expects quantity break data in the following format:

```typescript
interface QuantityBreak {
  id: string;
  minQuantity: number;
  maxQuantity: number | null; // null means no upper limit
  unitPrice: number;
  discount: number; // percentage as decimal (0.05 = 5%)
  currency: string;
}
```

### Sample Data

If no data is provided, the component will display sample data:

- 1-30 units: $43 (5% discount)
- 31-60 units: $40 (10% discount)
- 61-100 units: $38 (15% discount)
- 101+ units: $35 (20% discount)

## Styling

The component uses Tailwind CSS with custom design system colors and a `qb-` prefix to avoid conflicts:

- **Prefix**: All Tailwind classes use `qb-` prefix (e.g., `qb-flex`, `qb-bg-white`)
- **Custom Colors**:
  - `p-text`: #303030 (text color)
  - `p-border`: #e3e3e3 (primary border)
  - `p-border-secondary`: #ebebeb (secondary border)
  - `p-bg-surface`: #ffffff (surface background)
  - `p-bg-subtle`: #f3f3f3 (subtle background)

## Integration

The component integrates with the existing Shopify B2B theme extension system and uses the global `sb2bGlData` object for configuration and currency formatting.

## Browser Support

- Modern browsers with ES2020 support
- React 18+
- Tailwind CSS 3.3+
