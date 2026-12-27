// A single syntax theme for the dark Relay code surface, in both site themes.
export const relaySyntaxTheme = {
  name: 'relay',
  type: 'dark',
  colors: {
    'editor.background': '#171E2A',
    'editor.foreground': '#E9EDF2',
  },
  tokenColors: [
    { scope: ['comment', 'punctuation.definition.comment'], settings: { foreground: '#A1ADBC' } },
    { scope: ['string', 'markup.inline.raw', 'markup.raw', 'constant.other.symbol'], settings: { foreground: '#8CD3C5' } },
    { scope: ['constant.numeric', 'constant.language', 'constant.character', 'constant.other.option', 'support.constant', 'variable.language'], settings: { foreground: '#A1BCE0' } },
    { scope: ['keyword', 'storage', 'support.function', 'entity.name.function', 'entity.name.tag'], settings: { foreground: '#CEC4DF' } },
    { scope: ['entity.name.type', 'entity.other.attribute-name', 'support.type', 'variable.parameter', 'support.variable', 'meta.mapping.key', 'support.type.property-name'], settings: { foreground: '#A1BCE0' } },
    { scope: ['invalid', 'markup.deleted'], settings: { foreground: '#F0A39D' } },
    { scope: ['markup.inserted'], settings: { foreground: '#8BDDAD' } },
    { scope: ['markup.changed'], settings: { foreground: '#FFB58A' } },
  ],
};

// Astro forwards the fence metadata to Shiki. Preserve optional file titles.
export const snippetMetadata = {
  name: 'relay:snippet-metadata',
  pre(node) {
    const metadata = this.options.meta?.__raw ?? '';
    const title = /(?:^|\s)(?:title|filename)=(?:"([^"]*)"|'([^']*)'|([^\s]+))/.exec(metadata);
    if (title) node.properties.dataSnippetTitle = title[1] ?? title[2] ?? title[3];
  },
};

const languageLabels = {
  sh: 'Shell', shellscript: 'Shell', shell: 'Shell', bash: 'Bash', zsh: 'Zsh', fish: 'Fish',
  ps1: 'PowerShell', powershell: 'PowerShell', bat: 'Batch', cmd: 'Batch', console: 'Console',
  yaml: 'YAML', yml: 'YAML', json: 'JSON', jsonc: 'JSONC', toml: 'TOML', ini: 'INI',
  go: 'Go', js: 'JavaScript', javascript: 'JavaScript', jsx: 'JSX', ts: 'TypeScript', typescript: 'TypeScript', tsx: 'TSX',
  py: 'Python', python: 'Python', sql: 'SQL', http: 'HTTP', html: 'HTML', css: 'CSS',
  md: 'Markdown', markdown: 'Markdown', diff: 'Diff', dockerfile: 'Dockerfile',
  text: 'Text', txt: 'Text', plaintext: 'Text', plain: 'Text',
};

function element(tagName, properties = {}, children = []) {
  return { type: 'element', tagName, properties, children };
}

function text(value) {
  return { type: 'text', value };
}

function snippet(pre) {
  const language = String(pre.properties.dataLanguage ?? 'text');
  const normalizedLanguage = language.toLowerCase();
  const languageLabel = Object.hasOwn(languageLabels, normalizedLanguage) ? languageLabels[normalizedLanguage] : language;
  const title = pre.properties.dataSnippetTitle;
  const label = title || languageLabel;
  pre.properties.tabIndex = 0;
  pre.properties.role = 'region';
  pre.properties.ariaLabel = `${label} code example`;
  delete pre.properties.style;

  const heading = element('div', { className: ['relay-code-label'] }, [
    element('span', { className: ['relay-code-title'] }, [text(label)]),
    ...(title ? [element('span', { className: ['relay-code-language'] }, [text(languageLabel)])] : []),
  ]);
  const wrap = element('button', {
    className: ['relay-code-wrap'], type: 'button', ariaLabel: 'Wrap long lines', ariaPressed: 'false', hidden: true,
  }, [text('Wrap')]);
  const copy = element('button', {
    className: ['relay-code-copy'], type: 'button', ariaLabel: `Copy ${label} code`, hidden: true,
  }, [element('span', { className: ['relay-code-copy-icon'], ariaHidden: 'true' }), element('span', { className: ['relay-code-copy-label'] }, [text('Copy')])]);
  const actions = element('div', { className: ['relay-code-actions'] }, [wrap, copy]);
  const toolbar = element('div', { className: ['relay-code-toolbar'] }, [heading, actions]);
  const status = element('span', { className: ['visually-hidden', 'relay-code-status'], role: 'status', ariaLive: 'polite' });
  return element('div', { className: ['relay-code-snippet'] }, [toolbar, pre, status]);
}

// Run after Astro's Shiki plugin. The code remains selectable and readable
// without JavaScript, and the client enables only the controls it implements.
export function rehypeCodeSnippets() {
  return (tree) => {
    function visit(parent) {
      if (!parent.children) return;
      parent.children = parent.children.map(child => {
        if (child.type === 'element' && child.tagName === 'pre' && child.properties?.dataLanguage &&
            child.children?.some(node => node.type === 'element' && node.tagName === 'code')) {
          return snippet(child);
        }
        visit(child);
        return child;
      });
    }
    visit(tree);
  };
}
