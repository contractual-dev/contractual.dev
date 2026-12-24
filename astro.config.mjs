// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import tailwindcss from '@tailwindcss/vite';
import rehypeMermaid from 'rehype-mermaid';

// https://astro.build/config
export default defineConfig({
  site: 'https://contractual.dev',
  server: {
    port: 5200,
  },
  markdown: {
    rehypePlugins: [
      [
        rehypeMermaid,
        {
          strategy: 'img-svg',
          mermaidConfig: {
            theme: 'neutral',
            themeVariables: {
              fontFamily: 'system-ui, sans-serif',
              fontSize: '14px',
            },
          },
        },
      ],
    ],
  },
  integrations: [
    starlight({
      title: 'Contractual',
      head: [
        {
          tag: 'script',
          attrs: {
            async: true,
            src: 'https://www.googletagmanager.com/gtm.js?id=GTM-KVG5HRMM',
          },
        },
        {
          tag: 'script',
          content: 'window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag(\'js\', new Date());',
        },
      ],
      logo: {
        src: './src/assets/logo.svg',
        replacesTitle: true,
      },
      social: [
        {
          icon: 'github',
          label: 'GitHub',
          href: 'https://github.com/contractual-dev/contractual',
        },
      ],
      editLink: {
        baseUrl: 'https://github.com/contractual-dev/contractual.dev/edit/master/',
      },
      customCss: ['./src/styles/custom.css'],
      sidebar: [
        {
          label: 'Getting Started',
          items: [
            { label: 'Introduction', slug: 'getting-started' },
            { label: 'Installation', slug: 'getting-started/installation' },
            { label: 'Native downloads', slug: 'getting-started/downloads' },
            { label: 'Quickstart', slug: 'getting-started/quickstart' },
          ],
        },
        {
          label: 'Concepts',
          items: [
            { label: 'Release Flow', slug: 'concepts/release-flow' },
            { label: 'Local vs CI', slug: 'concepts/local-vs-ci' },
            { label: 'Coding agents', slug: 'concepts/coding-agents' },
            { label: 'Glossary', slug: 'concepts/glossary' },
            { label: 'Roadmap ↗', link: 'https://github.com/contractual-dev/contractual/blob/next/ROADMAP.md' },
          ],
        },
        {
          label: 'Breaking Change Detection',
          items: [
            { label: 'Overview', slug: 'breaking/overview' },
            { label: 'diff', slug: 'breaking/diff' },
            { label: 'breaking', slug: 'breaking/usage' },
            { label: 'Classifications', slug: 'breaking/classifications' },
          ],
        },
        {
          label: 'Linting',
          items: [
            { label: 'Overview', slug: 'linting/overview' },
            { label: 'Usage', slug: 'linting/usage' },
          ],
        },
        {
          label: 'Versioning',
          items: [
            { label: 'Overview', slug: 'versioning/overview' },
            { label: 'Usage', slug: 'versioning/usage' },
            { label: 'Pre-release', slug: 'versioning/pre-release' },
            { label: 'Changeset Format', slug: 'versioning/changeset-format' },
          ],
        },
        {
          label: 'GitHub Action',
          items: [
            { label: 'Setup', slug: 'github-action/setup' },
            { label: 'PR Checks', slug: 'github-action/pr-checks' },
            { label: 'Release Automation', slug: 'github-action/release' },
          ],
        },
        {
          label: 'Reference',
          collapsed: true,
          items: [
            { label: 'Configuration', slug: 'reference/configuration' },
            { label: 'CLI Commands', slug: 'reference/cli' },
            { label: 'Contract Management', slug: 'reference/contract' },
            { label: 'Exit Codes', slug: 'reference/exit-codes' },
            { label: 'OpenAPI 3.0 and 3.1 Support', slug: 'reference/openapi-support' },
          ],
        },
        {
          label: 'Recipes',
          collapsed: true,
          items: [
            { label: 'OpenAPI + TypeScript', slug: 'recipes/openapi-typescript' },
            { label: 'JSON Schema + Events', slug: 'recipes/json-schema-events' },
            { label: 'No Breaking Changes', slug: 'recipes/no-breaking-changes' },
            { label: 'Monorepo', slug: 'recipes/monorepo' },
          ],
        },
        { label: 'Contact', slug: 'contact' },
      ],
    }),
  ],

  vite: {
    plugins: [tailwindcss()],
  },
});
