import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
// https://vite.dev/config/
export default defineConfig({
  plugins: [
    tailwindcss(), // Tailwind должен быть первым для правильной обработки CSS
    react(),
  ],
  resolve: {
    alias: {
      "@": "/src",
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          // Core React and routing
          "react-vendor": ["react", "react-dom", "react-router-dom"],
          // UI components (largest chunk)
          "ui-vendor": [
            "lucide-react",
            "@radix-ui/react-dialog",
            "@radix-ui/react-select",
            "@radix-ui/react-tabs",
          ],
          // Charts and trading libraries
          "charts-vendor": ["lightweight-charts", "sonner"],
          // Utilities
          "utils-vendor": ["clsx", "class-variance-authority"],
        },
      },
    },
    chunkSizeWarningLimit: 600, // Increase limit to 600KB for better UX
  },
});
