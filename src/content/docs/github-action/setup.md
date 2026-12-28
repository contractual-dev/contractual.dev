Start with a pull request check. It shows contributors what changed, identifies the minimum version increment and flags missing changesets. You can run it without giving Contractual permission to edit the repository.

The upcoming beta needs an [approved baseline in Git](/recipes/git-only-contracts/) for each contract. Start with an edit to an existing contract. Adding or removing a contract changes the inventory and currently prevents the full comparison.

## Check a pull request

Save this workflow as `.github/workflows/contracts.yml`. It pins the Action and CLI source separately and builds the CLI on a GitHub-hosted Linux runner.

```yaml
name: Contract review
on: pull_request
permissions:
  contents: read

env:
  CORE_SHA: cca939ee9e9a798fe9fb9307c56aa6dc4ef6de8f

jobs:
  analyze:
    if: github.event.pull_request.head.repo.full_name != github.repository || github.head_ref != 'contractual/version-contracts'
    runs-on: ubuntu-latest
    outputs:
      digest: ${{ steps.review.outputs.report-sha256 }}
      url: ${{ steps.upload.outputs.artifact-url }}
    steps:
      - uses: actions/checkout@d23441a48e516b6c34aea4fa41551a30e30af803
        with:
          repository: contractual-dev/contractual
          ref: ${{ env.CORE_SHA }}
          path: core
          persist-credentials: false
      - id: build
        working-directory: core
        env:
          GOTOOLCHAIN: go1.26.12
        run: |
          CGO_ENABLED=0 go build -mod=readonly -trimpath -o "$RUNNER_TEMP/contractual" ./cmd/contractual
          echo "digest=$(sha256sum "$RUNNER_TEMP/contractual" | cut -d' ' -f1)" >> "$GITHUB_OUTPUT"
      - uses: actions/checkout@d23441a48e516b6c34aea4fa41551a30e30af803
        with:
          ref: ${{ github.sha }}
          fetch-depth: 0
          persist-credentials: false
      - env:
          BASE: ${{ github.event.pull_request.base.sha }}
          HEAD: ${{ github.event.pull_request.head.sha }}
        run: |
          test "$(git show -s --format=%P "$GITHUB_SHA")" = "$BASE $HEAD"
          git -c core.hooksPath=/dev/null switch --detach "$HEAD"
      - id: review
        uses: contractual-dev/action/review@7467fd1f0f11f33217f26eeec98180d0a4148119
        with:
          phase: analyze
          cli: ${{ runner.temp }}/contractual
          cli-sha256: ${{ steps.build.outputs.digest }}
          core-sha: ${{ env.CORE_SHA }}
          report: ${{ runner.temp }}/review.json
      - id: upload
        uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9
        with:
          name: review-${{ github.run_attempt }}
          path: ${{ steps.review.outputs.report-path }}
          if-no-files-found: error

  feedback:
    needs: analyze
    runs-on: ubuntu-latest
    steps:
      - uses: actions/download-artifact@9000827ccba6bdab643e8b6fd33ac0654aef8333
        with:
          name: review-${{ github.run_attempt }}
          path: ${{ runner.temp }}/evidence
      - uses: contractual-dev/action/review@7467fd1f0f11f33217f26eeec98180d0a4148119
        with:
          phase: feedback
          core-sha: ${{ env.CORE_SHA }}
          report: ${{ runner.temp }}/evidence/review.json
          report-sha256: ${{ needs.analyze.outputs.digest }}
          artifact-url: ${{ needs.analyze.outputs.url }}
```

Open a PR that makes a required response field optional. Look for the breaking change in the job summary. **Analysis produces the report. Feedback enforces the result.** Require both jobs for ordinary changes. When retrying, rerun both together so the artifact belongs to the same attempt.

To allow an intentional break, set `fail-on-breaking: 'false'` in both review steps. A sufficient changeset is still required.

## Add PR comments

The workflow above writes to the job summary. For comments on same-repository PRs, give only `feedback` the additional `pull-requests: write` permission, retain `contents: read` and pass `github-token: ${{ github.token }}` to its review step. [Serialize comment updates per PR](https://github.com/contractual-dev/action/blob/7467fd1f0f11f33217f26eeec98180d0a4148119/review/README.md). Keep fork reviews read-only.

## Automate the next step

The workflow reserves the bot's `contractual/version-contracts` branch for [proposal verification](https://github.com/contractual-dev/action/blob/7467fd1f0f11f33217f26eeec98180d0a4148119/proposal/README.md). Set that up before enabling the proposal writer.

1. On a default-branch push, run `proposal` with `phase: plan` and inspect the proposed versions.
2. Let a separate job with write access run `phase: propose`. Enable GitHub Actions PR creation in the repository.
3. Run `phase: verify` against the proposal's base. Review the generated versions and changelogs, then use a regular merge commit.
4. If consumers install packages, [publish the approved contracts](/versioning/publishing/) in a separate job. Git-only projects can stop after the merge.
