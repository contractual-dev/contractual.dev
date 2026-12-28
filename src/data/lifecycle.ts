// The Acme example is a simulation. No GitHub or registry operations run here.
export const lifecycleScenes = [
  {
    id: 'review',
    label: 'Review',
    title: 'You added refunds.',
    highlight: 'Why a major release?',
    summary: 'An earlier PR removed an endpoint. Contractual checks both changes against the last approved version.',
    next: 'Review versions',
  },
  {
    id: 'approve',
    label: 'Approve',
    title: 'One approval.',
    highlight: 'Two independent versions.',
    summary: 'Your changeset requests a minor bump. The earlier removal requires a major bump for Payments.',
    next: 'Merge version PR',
  },
  {
    id: 'publish',
    label: 'Publish',
    title: 'Approved in Git.',
    highlight: 'Ready to publish.',
    verified: 'Verified in the registry.',
    summary: 'Acme publishes both contracts to GitHub Packages. Contractual reads each package back and checks it against the approved files.',
    action: 'Publish packages',
    next: 'Open Checkout',
  },
  {
    id: 'upgrade',
    label: 'Upgrade',
    title: 'Upgrade Payments',
    highlight: 'in Checkout.',
    summary: 'You’re on the Checkout team. Pin the exact Payments schema with npm, then use it offline without cloning the Payments repository.',
    action: 'Run npm install',
    next: 'Replay demo',
  },
] as const;
