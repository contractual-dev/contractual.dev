/** Draft next-beta documentation navigation. The pages describe topics, not shipped behavior. */
export type OutlinePage = {
  path: string;
  title: string;
  question: string;
  sections: string[];
  nextSteps?: { title: string; description: string; path: string }[];
};

export type OutlineGroup = {
  title: string;
  pages: OutlinePage[];
};

export const docsOutline: OutlineGroup[] = [
  {
    title: 'Introduction',
    pages: [
      { path: '/getting-started/', title: 'Getting Started', question: 'How do I start with one local contract?', sections: ['What is a contract?', 'Install the CLI', 'What are changesets and releases?', 'Create a contract', 'Review a change', 'Choose your next step'], nextSteps: [
        { title: 'Manage a contract', description: 'Start with the native CLI installation path.', path: '/getting-started/installation/' },
        { title: 'Use a published contract', description: 'Start with a package and no producer checkout.', path: '/getting-started/consumer/' },
      ] },
      { path: '/getting-started/installation/', title: 'Installation', question: 'How can I install the Contractual CLI?', sections: ['Native CLI', 'Homebrew on macOS', 'Shell installer on Linux', 'Windows and direct downloads'], nextSteps: [
        { title: 'How it works', description: 'Follow a contract from edit to approved release.', path: '/concepts/release-flow/' },
      ] },
      { path: '/getting-started/consumer/', title: 'Getting Started as a Consumer', question: 'How do I use a published contract without a producer checkout?', sections: ['Find a package', 'Install or download it', 'Find the entrypoint', 'Use the original references'], nextSteps: [
        { title: 'Find a package', description: 'See how registry discovery and exact lookup differ.', path: '/registry/overview/' },
        { title: 'Use the contract', description: 'Install or download with native package tools.', path: '/packages/consuming/' },
      ] },
      { path: '/concepts/why-contractual/', title: 'Why Contractual', question: 'What problem does Contractual solve?', sections: ['Compatibility', 'Independent versions', 'Changesets', 'Package dependencies', 'Coding agents'] },
      { path: '/concepts/release-flow/', title: 'How It Works', question: 'What happens between a schema edit and a consumer download?', sections: ['Define contracts', 'Edit and review', 'Record intent', 'Approve', 'Publish', 'Consume'], nextSteps: [
        { title: 'Explore the example', description: 'Follow the Payments release in the interactive demo.', path: '/#journey-panel-review' },
        { title: 'Install the CLI', description: 'Get the released CLI for your platform.', path: '/getting-started/installation/' },
      ] },
      {
        path: '/concepts/technical-decisions/',
        title: 'Technical Decisions',
        question: 'Why does Contractual compare contracts twice, version them independently, and separate approval from publication?',
        sections: ['Independent versions', 'Comparison baselines', 'Changesets', 'Combined increments', 'Request and response compatibility', 'Git approvals', 'Publication retries', 'Package managers'],
      },
    ],
  },
  {
    title: 'API Reference',
    pages: [
      { path: '/reference/cli/', title: 'Command Line Interface', question: 'Which command performs this task?', sections: ['Command groups', 'Read-only commands', 'Mutating commands', 'Deprecated aliases'] },
      { path: '/reference/configuration/', title: 'Configuration', question: 'What must I configure?', sections: ['Optional project configuration', 'Entrypoint overrides', 'Services', 'Managed version fields'] },
      { path: '/reference/contract/', title: 'Contract Directory', question: 'Which files define a contract?', sections: ['Entrypoints', 'Version ownership', 'Local references', 'Npm publication opt-in'] },
      { path: '/reference/artifact-format/', title: 'Artifact Format', question: 'What is in an exported or published package?', sections: ['Package layout', 'Manifest', 'File integrity', 'Format version'] },
      { path: '/reference/github-action/', title: 'GitHub Action', question: 'What do Check, Release and Publish do?', sections: ['Modes', 'PR evidence', 'Approval and delivery', 'Permissions and reports'] },
    ],
  },
  {
    title: 'Guides',
    pages: [
      { path: '/versioning/writing-changesets/', title: 'Writing Changesets', question: 'How do I record why a contract changed?', sections: ['What changed?', 'Why did it change?', 'How should a consumer update?', 'When no changeset is needed'], nextSteps: [
        { title: 'Compare contracts', description: 'Review the PR and cumulative findings.', path: '/breaking/diff/' },
      ] },
      { path: '/breaking/diff/', title: 'Comparing Contracts', question: 'What changed in this PR and since the last approval?', sections: ['This PR', 'Since approval', 'Breaking gate', 'Explicit baselines'], nextSteps: [
        { title: 'Plan a version', description: 'See how reviewed intent becomes a proposal.', path: '/versioning/overview/' },
      ] },
      { path: '/versioning/overview/', title: 'Versioning and Publishing', question: 'What are the steps from change to download?', sections: ['Plan and apply', 'Approve', 'Publish', 'Consume'], nextSteps: [
        { title: 'Approve a release', description: 'Review the exact versions and source commit.', path: '/versioning/approving/' },
        { title: 'Stay in Git', description: 'Follow the versioning path without a registry.', path: '/recipes/git-only-contracts/' },
      ] },
      { path: '/versioning/approving/', title: 'Approving Releases', question: 'What exactly does review authorize?', sections: ['Version proposal', 'Reviewed inputs', 'Approval commit', 'Release tag'], nextSteps: [
        { title: 'Publish the release', description: 'Deliver the approved versions separately.', path: '/versioning/publishing/' },
      ] },
      { path: '/versioning/publishing/', title: 'Publishing Releases', question: 'How do I deliver an approved version?', sections: ['Check outstanding work', 'Verify the destination', 'Publish exact bytes', 'Review delivery results'], nextSteps: [
        { title: 'Recover a delivery', description: 'Resume unresolved work from the same approval.', path: '/versioning/recovery/' },
        { title: 'Use the package', description: 'Follow the contract from a consumer repository.', path: '/packages/consuming/' },
      ] },
      { path: '/github-action/setup/', title: 'Automating', question: 'How should my repository run the Action?', sections: ['Check workflow', 'Release workflow', 'Publish workflow', 'Permissions and recovery'] },
      { path: '/packages/export/', title: 'Exporting Packages', question: 'How do I inspect a package locally?', sections: ['Enable packaging', 'Export a preview', 'Check included files', 'Use the entrypoint'] },
      { path: '/packages/consuming/', title: 'Consuming Contracts', question: 'How do I use a published or local contract?', sections: ['Install, link or download', 'Find the schema', 'Resolve references', 'Declare service usage'] },
      { path: '/registry/overview/', title: 'Registry', question: 'How do I find and compare published contracts?', sections: ['List when supported', 'Inspect a known package', 'Compare exact versions', 'Access limitations'], nextSteps: [
        { title: 'Use the contract', description: 'Install or download the exact package.', path: '/packages/consuming/' },
      ] },
      { path: '/versioning/pre-release/', title: 'Prereleases', question: 'How do I run a beta channel?', sections: ['Enter prerelease mode', 'Review pending changes', 'Protect the stable channel', 'Exit prerelease mode'] },
      { path: '/versioning/recovery/', title: 'Recovering Releases', question: 'What if a tag or upload fails?', sections: ['Find the approved release', 'Check what was delivered', 'Retry unresolved work', 'Stop on a conflict'] },
      { path: '/recipes/git-only-contracts/', title: 'Git-only Contracts', question: 'Can I use releases without npm?', sections: ['Keep contracts in Git', 'Review versions', 'Tag an approval', 'Compare history'] },
      { path: '/recipes/multiple-contracts/', title: 'Multiple Contracts', question: 'Can contracts version separately?', sections: ['One directory per contract', 'Independent versions', 'One approval group', 'Per-contract delivery'] },
    ],
  },
  {
    title: 'Help',
    pages: [
      { path: '/faq/', title: 'Frequently Asked Questions', question: 'Where can I find a short answer?', sections: ['Do I need a changeset?', 'Does approval publish?', 'Do I need npm locally?', 'Why is a package missing from discovery?'] },
    ],
  },
];

export const navigationPages = docsOutline.flatMap((group) => group.pages);

// Existing public documentation URLs reserved while their beta content is reviewed.
// They stay out of the compact sidebar until a complete page is ready.
const retainedRoutes = [
  ['/breaking/classifications/', 'Change Classifications'],
  ['/breaking/overview/', 'Breaking Change Detection'],
  ['/breaking/usage/', 'Using Compatibility Checks'],
  ['/concepts/glossary/', 'Glossary'],
  ['/concepts/local-vs-ci/', 'Local and CI Workflows'],
  ['/contact/', 'Contact'],
  ['/getting-started/quickstart/', 'Quickstart'],
  ['/github-action/pr-checks/', 'Pull Request Checks'],
  ['/github-action/release/', 'Release Automation'],
  ['/linting/overview/', 'Linting'],
  ['/linting/usage/', 'Using Linters'],
  ['/recipes/json-schema-events/', 'JSON Schema Events'],
  ['/recipes/monorepo/', 'Monorepos'],
  ['/recipes/no-breaking-changes/', 'No Breaking Changes'],
  ['/recipes/openapi-typescript/', 'OpenAPI and TypeScript'],
  ['/reference/exit-codes/', 'Exit Codes'],
  ['/reference/openapi-support/', 'OpenAPI Support'],
  ['/versioning/changeset-format/', 'Changeset Format'],
  ['/versioning/usage/', 'Using Versioning'],
] as const;

export const docsPages: OutlinePage[] = [
  ...navigationPages,
  ...retainedRoutes.map(([path, title]) => ({
    path,
    title,
    question: 'This existing documentation route is reserved for the next beta.',
    sections: [],
  })),
];
