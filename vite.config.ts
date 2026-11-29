import path from "path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Poll on Windows so saves in OneDrive also trigger live updates.
    watch: { usePolling: process.platform === "win32", interval: 200 },
  },
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, "./src") },
  },
})
