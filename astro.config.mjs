import { defineConfig } from 'astro/config';
import { relaySyntaxTheme, snippetMetadata, rehypeCodeSnippets } from './src/markdown/code-snippets.mjs';

export default defineConfig({
  output: 'static',
  build: { format: 'directory' },
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  markdown: {
    shikiConfig: {
      theme: relaySyntaxTheme,
      transformers: [snippetMetadata],
    },
    rehypePlugins: [rehypeCodeSnippets],
  },
  server: { host: '127.0.0.1', port: 4321 },
});
