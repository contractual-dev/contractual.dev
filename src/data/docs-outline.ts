/** Draft next-beta documentation navigation. The pages describe topics, not shipped behavior. */
export type OutlinePage = {
  path: string;
  title: string;
  question: string;
  sections: string[];
};

export type OutlineGroup = {
  title: string;
  pages: OutlinePage[];
};

export const docsOutline: OutlineGroup[] = [
  {
    title: 'Introduction',
    pages: [
      { path: '/getting-started/', title: 'Getting Started', question: 'How do I start with one local contract?', sections: ['What is a contract?', 'What are changesets and releases?', 'Create a contract', 'Review a change', 'Choose your next step'] },
      { path: '/getting-started/consumer/', title: 'Getting Started as a Consumer', question: 'How do I use a published contract without a producer checkout?', sections: ['Find a package', 'Install or download it', 'Find the entrypoint', 'Use the original references'] },
      { path: '/concepts/why-contractual/', title: 'Why Contractual', question: 'What problem does Contractual solve?', sections: ['Schema compatibility', 'Independent versions', 'Reviewable release intent', 'Native package tools'] },
      { path: '/concepts/release-flow/', title: 'How It Works', question: 'What happens between a schema edit and a consumer download?', sections: ['Edit a contract', 'Record intent', 'Review and approve', 'Deliver and verify'] },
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
      { path: '/versioning/writing-changesets/', title: 'Writing Changesets', question: 'How do I record why a contract changed?', sections: ['What changed?', 'Why did it change?', 'How should a consumer update?', 'When no changeset is needed'] },
      { path: '/breaking/diff/', title: 'Comparing Contracts', question: 'What changed in this PR and since the last approval?', sections: ['This PR', 'Since approval', 'Breaking gate', 'Explicit baselines'] },
      { path: '/versioning/overview/', title: 'Versioning and Publishing', question: 'What are the steps from change to download?', sections: ['Plan and apply', 'Approve', 'Publish', 'Consume'] },
      { path: '/versioning/approving/', title: 'Approving Releases', question: 'What exactly does review authorize?', sections: ['Version proposal', 'Reviewed inputs', 'Approval commit', 'Release tag'] },
      { path: '/versioning/publishing/', title: 'Publishing Releases', question: 'How do I deliver an approved version?', sections: ['Check outstanding work', 'Verify the destination', 'Publish exact bytes', 'Review delivery results'] },
      { path: '/github-action/setup/', title: 'Automating', question: 'How should my repository run the Action?', sections: ['Check workflow', 'Release workflow', 'Publish workflow', 'Permissions and recovery'] },
      { path: '/packages/export/', title: 'Exporting Packages', question: 'How do I inspect a package locally?', sections: ['Enable packaging', 'Export a preview', 'Check included files', 'Use the entrypoint'] },
      { path: '/packages/consuming/', title: 'Consuming Contracts', question: 'How do I use a published or local contract?', sections: ['Install, link or download', 'Find the schema', 'Resolve references', 'Declare service usage'] },
      { path: '/registry/overview/', title: 'Registry', question: 'How do I find and compare published contracts?', sections: ['List when supported', 'Inspect a known package', 'Compare exact versions', 'Access limitations'] },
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

export const docsPages = docsOutline.flatMap((group) => group.pages);
