import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  define: {
    "process.env.NODE_ENV": JSON.stringify("production")
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    cssCodeSplit: false,
    lib: {
      entry: "src/foundry.tsx",
      formats: ["es"],
      fileName: () => "foundry-module.js",
      cssFileName: "foundry-module"
    },
    rollupOptions: {
      output: {
        assetFileNames: (assetInfo) => {
          if (assetInfo.name?.endsWith(".css")) return "foundry-module.css";
          return "assets/[name]-[hash][extname]";
        }
      }
    }
  }
});
