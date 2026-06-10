import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";

export default defineConfig({
	plugins: [react(), tailwindcss()],
	resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
	server: {
		port: 5173,
		proxy: {
			"/api": "http://localhost:3000",
			"/uploads": "http://localhost:3000",
			"/exports": "http://localhost:3000",
		},
	},
	test: { environment: "jsdom" },
});
