export type LifecycleScene = {
  id: 'author' | 'review' | 'approve' | 'deliver' | 'recover' | 'consume';
  label: string;
  navLabel: string;
  title: string;
  summary: string;
  guideLabel: string;
  guidePath: string;
};

// The Acme story is an illustration of the planned next beta, not a live release.
export const lifecycleScenes: LifecycleScene[] = [
  {
    id: 'author',
    label: 'Author',
    navLabel: 'Author',
    title: 'Edit the contract at its source',
    summary: 'Payments keeps its original OpenAPI files and version in Git. The refunds edit needs no copied snapshot.',
    guideLabel: 'Set up a contract',
    guidePath: '/reference/contract/',
  },
  {
    id: 'review',
    label: 'Review',
    navLabel: 'Review',
    title: 'See both kinds of change',
    summary: 'The refunds PR is compatible; an earlier route removal makes the cumulative change breaking. Check passes after the developer adds the missing changeset.',
    guideLabel: 'Review breaking changes',
    guidePath: '/breaking/diff/',
  },
  {
    id: 'approve',
    label: 'Approve',
    navLabel: 'Approve',
    title: 'Approve exact versions in Git',
    summary: 'The Version Contracts PR proposes Payments 3.0.0 and a separate Orders 1.8.3 documentation patch. Merging it approves the release in Git; nothing is published yet.',
    guideLabel: 'Approve a release',
    guidePath: '/versioning/approving/',
  },
  {
    id: 'deliver',
    label: 'Deliver',
    navLabel: 'Deliver',
    title: 'Publish after approval',
    summary: 'Publish delivers Payments, but the Orders request times out. The run fails with partial delivery until Orders is verified.',
    guideLabel: 'Publish contracts',
    guidePath: '/versioning/publishing/',
  },
  {
    id: 'recover',
    label: 'Recover',
    navLabel: 'Retry',
    title: 'Retry the same approved release',
    summary: 'A fresh runner checks the same approved versions, skips matching Payments, and verifies Orders before uploading anything.',
    guideLabel: 'Recover a partial release',
    guidePath: '/versioning/recovery/',
  },
  {
    id: 'consume',
    label: 'Consume',
    navLabel: 'Use',
    title: 'Use the original schema offline',
    summary: 'The exact Payments package keeps openapi.yaml and its references together. Consumers read them offline without the CLI.',
    guideLabel: 'Consume a contract',
    guidePath: '/packages/consuming/',
  },
];
