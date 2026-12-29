import adapter from "@sveltejs/adapter-node";
import { sveltekit } from "@sveltejs/kit/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, loadEnv } from "vite";

// The CARTO basemap serves its style from one host and its tiles from the others.
const mapHosts = [
  "https://basemaps.cartocdn.com",
  "https://*.basemaps.cartocdn.com",
] as const;

export default defineConfig(({ mode }) => {
  // Empty when the API shares the origin of the site, as in production.
  const apiUrl = loadEnv(mode, process.cwd()).VITE_API_URL;
  const apiHosts = apiUrl ? [new URL(apiUrl).origin as "http://localhost"] : [];

  return {
    plugins: [
      tailwindcss(),
      sveltekit({
        adapter: adapter(),
        csp: {
          directives: {
            "default-src": ["self"],
            "script-src": ["self"],
            // MapLibre and Svelte set inline style attributes.
            "style-src": ["self", "unsafe-inline"],
            "img-src": ["self", "data:", "blob:", ...mapHosts],
            "connect-src": ["self", ...apiHosts, ...mapHosts],
            "worker-src": ["self", "blob:"],
            "object-src": ["none"],
            "base-uri": ["self"],
            "form-action": ["self"],
            "frame-ancestors": ["none"],
          },
        },
      }),
    ],
    server: {
      port: 5173,
      proxy: {
        "/api": {
          target: "http://localhost:3000",
          changeOrigin: true,
        },
      },
    },
  };
});
