import react from "@vitejs/plugin-react";
import path from "path";
import { defineConfig } from "vite";
import { getOutputDir } from "../vite-utils.ts";

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    outDir: getOutputDir(mode, __dirname),
    rollupOptions: {
      input: {
        "cart-tax-exemption": "src/main.jsx",
      },
      output: {
        entryFileNames: "cart-tax-exemption.js",
        chunkFileNames: "cart-tax-exemption.[name].js",
        assetFileNames: (assetInfo) => {
          if (/\.(css)$/.test(assetInfo.name || "")) {
            return "cart-tax-exemption.css";
          }
          return "[name].[ext]";
        },
      },
    },
    emptyOutDir: false,
  },
}));
