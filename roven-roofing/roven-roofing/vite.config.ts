import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { whop } from "@whop/cli/vite";

export default defineConfig({
  plugins: [tanstackStart(), react(), whop()],
});
