import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { getOutputDir } from "../vite-utils";

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  build: {
    // Thư mục output trực tiếp vào extensions
    outDir: getOutputDir(mode, __dirname),

    // Không xóa thư mục output để giữ lại các file khác
    emptyOutDir: false,

    // Cấu hình rollup options
    rollupOptions: {
      input: {
        netterm: "./src/main.tsx", // Chỉ build file main.tsx
      },
      output: {
        // Tên file JS cố định
        entryFileNames: "netterm.js",
        // Tên file CSS cố định
        chunkFileNames: "netterm.css",
        // Tên file assets khác
        assetFileNames: (assetInfo) => {
          const fileName = assetInfo.name || "asset";
          if (/\.(css)$/.test(fileName)) {
            return "netterm.css";
          }
          if (/\.(png|jpe?g|svg|gif|tiff|bmp|ico)$/i.test(fileName)) {
            return "images/[name].[ext]";
          }
          return "[name].[ext]";
        },
      },
    },

    sourcemap: false,

    minify: "terser",

    target: "es2015",
  },
}));
