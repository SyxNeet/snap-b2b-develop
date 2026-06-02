#!/bin/bash

# Build and deploy script for quantity breaks component

echo "Building quantity breaks component..."

# Build the component
npm run build

if [ $? -eq 0 ]; then
    echo "✅ Build successful!"
    echo "Files generated:"
    echo "  - ../../extensions/theme-extension/assets/quantity-breaks-react.js"
    echo "  - ../../extensions/theme-extension/assets/quantity-break.css"
    echo ""
    echo "The component is ready to be used in the quantity-breaks.liquid block."
else
    echo "❌ Build failed!"
    exit 1
fi
