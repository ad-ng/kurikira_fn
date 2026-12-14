import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';


export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'kurikira-static-pages',
      configureServer(server) {
        // Resolve public directory indexes before Vite falls back to the SPA entry point.
        server.middlewares.use((request, _response, next) => {
          const httpRequest = request as typeof request & { url?: string; method?: string };
          if (httpRequest.url && (httpRequest.method === 'GET' || httpRequest.method === 'HEAD')) {
            httpRequest.url = httpRequest.url.replace(
              /^(\/(?:privacy|terms|data-deletion|integrations))\/?(?=\?|$)/,
              '$1/index.html',
            );
          }
          next();
        });
      },
    },
  ],
  server: { port: 5173, strictPort: true },
});
