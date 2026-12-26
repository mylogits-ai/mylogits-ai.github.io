# Publishing workflow

Anant Kumar, founder and editor-in-chief, has sole editorial authority. Codex can prepare work and report validation results. A reviewer can recommend release. Only Anant can approve it.

## 1. Develop privately

The designated private repository is `mylogits-ai/editorial`. The operational layout uses cases per slug and revision. The table below describes responsibilities. Do not create or initialize the repository without Anant’s explicit authorization. Before use, verify private visibility, authorized membership and restricted logs, backups and previews. If those checks fail, pause private work. Never use public branches, forks, issues, pull requests or previews for unpublished material.

| Private path | Purpose |
| --- | --- |
| `AGENTS.md` | Independent instructions approved by Anant before editorial work |
| `research/<slug>/` | Source notes, derivations, experiments and references to restricted datasets |
| `drafts/<slug>/` | Manuscript, code and working figures |
| `reviews/<slug>/<revision>/` | Reviewer, date, checklist, evidence, preview, unresolved issues and maintenance owner |
| `approvals/<slug>/<revision>/` | Frozen manifest, decision, reassessments and release receipts |

The private root instructions must independently establish Anant’s exclusive authority, permitted work and access, confidentiality, source verification, prohibition on fabricated evidence, local review steps, export restrictions and separate authorization for Git and release operations. Public instructions do not apply automatically. Keep approved versions of the template and checklist available privately and reconcile changes before use.

Start with a learning objective and source inventory. Check sources, derive claims and retain run evidence in research. Draft only from verified material, identify open questions and resolve them in private review. Restrict raw data according to its license.

## 2. Validate and freeze a candidate

Complete the [checklist](REVIEW_CHECKLIST.md) against the [style guide](STYLE_GUIDE.md). Prepare a clean export in an isolated private directory and render it privately. Freeze a new revision for each candidate. The private approval manifest records the following.

- Candidate ID, private source revision, intended destination and publication window.
- Exact relative destination paths and SHA-256 hashes of every article file, metadata file, figure, component supplied with the article and download.
- Full renderer source commit, relevant template, configuration and interactive component revisions or hashes, runtime versions and SHA-256 of each applicable dependency lockfile.
- Reviewer, technical review date, validation commands and outcomes, references to supporting evidence and a retained preview of the exact export.

Give Anant the manifest, preview, limitations and validation evidence. Keep private identifiers and review records out of the public bundle.

## 3. Obtain explicit approval

Record Anant’s unambiguous approval to publish in the private workspace. Retain his actual decision, date, candidate ID, manifest, destination and any restrictions. A request for changes returns the article to private development. Silence, approval of a topic, automated checks and approval of a different revision do not qualify.

Any change to approved material invalidates the previous approval for the changed bundle. Repeat affected checks, regenerate the manifest and obtain fresh approval. Stop if approval is withdrawn. If timing is restricted, remember that a public push itself discloses the article.

## Rendering changes

Compare renderer inputs with the approved manifest whenever templates, dependencies, configuration or components change, including site-wide rebuilds of published articles. Re-render affected pages privately, compare output and exercise interactions and accessible alternatives. Record the differences, evidence and decision alongside the original approval.

- **Cosmetic** — spacing or styling changes that preserve legibility, meaning, accessibility and behavior may retain existing approval after documented checks. Record the new renderer and lock identities.
- **Material or uncertain** — changed equations, clipped labels, different chart scales, altered defaults, numerical output, keyboard behavior or missing content block release. Resolve defects, repeat affected validation and obtain Anant’s renewed approval for material changes. Escalate uncertain classifications to Anant before proceeding.

This exception for cosmetic rendering never waives fresh approval for a changed article bundle.

## Controlled transfer

After approval and within its timing restrictions, copy only listed regular files from the frozen export to their approved public paths. Reject symlinks, path traversal, unexpected files and hash mismatches. Never merge private history or give the public workflow private access. Compare the resulting inventory and hashes, inspect the full diff including untracked files and stop on discrepancies.

Confirm separate operational authorization before committing, pushing or deploying. One instruction may cover multiple named actions. Check destination, timing and automation triggers before pushing. A public push discloses the material even before deployment.

## Release verification

1. Identify the reviewed public source by full commit SHA. Verify the committed files against the approved manifest and reconcile renderer inputs. Record the authorized SHA privately. Never select a moving branch tip as the release identity.
2. Supply that SHA to the authorized manual workflow. Check out the exact commit in a clean environment, verify HEAD, runtime and lock hashes, and build once using frozen dependencies. Stop on any unexplained difference.
3. Inspect the final site including search, feeds and downloads. Record the source SHA, workflow run and attempt, unique artifact ID, SHA-256 digest of the packaged artifact and validation results in a trusted release receipt. Bind deployment authorization to that receipt.
4. Fetch that exact artifact by ID from the verified run. Recompute its digest over the same bytes and compare with the receipt before deploying without rebuilding. Reject missing, expired or mismatched artifacts. A replacement build needs fresh verification and deployment authorization.
5. Complete live checks and record the URL, time, revision and outcome privately. Retain the previous approved artifact and receipt for authorized rollback.

## Corrections and incidents

For an error, record the affected version and evidence privately. Assess the impact with Anant. Prepare a corrected candidate through the same approval process, update the revision date and disclose substantive changes and their effect on conclusions. For invalid conclusions, recommend a prominent correction or withdrawal.

For accidental disclosure or a broken release, stop further releases, notify Anant privately and identify affected files and surfaces without repeating sensitive content. Seek authorization for containment, withdrawal or rollback to a known-good approved artifact. Check caches, feeds, downloads, indexes, logs and Git history. Removing a page cannot retract existing copies. Record actions and verify the outcome before resuming.

See the [release runbook](../docs/RELEASE.md). Include the exact publication.json change in the approved transfer. Keep decision records, signatures and supporting evidence private.
