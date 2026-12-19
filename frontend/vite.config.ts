import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const API_ORIGIN = process.env.ATLAS_API_ORIGIN ?? "http://localhost:8080";

export default defineConfig({
  plugins: [react()],
  base: "./",
  server: {
    proxy: { "/api": API_ORIGIN },
  },
  preview: {
    proxy: { "/api": API_ORIGIN },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
