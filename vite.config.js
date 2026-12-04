import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  // This repository is published at https://alpha791.github.io/online_class/
  base: "/online_class/",
  plugins: [react()],
  build: { outDir: "dist" },
});
