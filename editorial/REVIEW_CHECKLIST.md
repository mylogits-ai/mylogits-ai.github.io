# Article review checklist

Complete a copy privately for each revision. Record the candidate ID, reviewer, date and supporting evidence. Mark an inapplicable item with a reason. Unresolved applicable checks block the corresponding step. Approval and release authorization are mandatory.

## Before requesting approval

- [ ] The title, summary, prerequisites and conclusion match the article’s scope. Validate the [metadata contract](../docs/ARCHITECTURE.md#article-metadata). Required fields are `title`, `summary`, `author`, `slug`, `kind`, `category`, `topics`, `difficulty`, `prerequisites`, `published` and `reviewed`.
- [ ] Check optional `updated` (mandatory for substantive revisions), paired `series` and `part`, `cover` with alt text and `resources` with working downloads. Confirm computed reading time, approved taxonomy, accurate dates and the next private freshness check.
- [ ] Each technical claim is supported by a checked primary source, derivation or run. References resolve to the intended version and location. Quotes and credits are accurate.
- [ ] A reviewer independently retraced the derivation, checked assumptions and dimensions and tested representative and boundary cases.
- [ ] Code ran in a clean documented environment. Inputs, outputs, dependencies, commands, tolerances and limitations are recorded.
- [ ] Paper claims, independent observations and interpretations are distinguished. Baselines, data splits, budgets, controls, seeds, run counts and uncertainty support the comparison.
- [ ] Each number and plot traces to evidence. Negative outcomes and confounders are disclosed. No placeholder results remain.
- [ ] Anant approved the applicable licensing terms. Rights, attribution, privacy, conflicts and material assistance have been reviewed for text, data, code and figures.
- [ ] The private preview passes schema, math, code, link and rendering checks. Figures and controls work on narrow screens, by keyboard and with scripts disabled where applicable. Static alternatives convey the key result.
- [ ] The proposed release manifest covers every file. Inspect metadata, image EXIF, notebook outputs, comments and downloads for secrets, personal data, private paths and research notes.

- [ ] Record the renderer revision, component and configuration identities, dependency lock hashes, test results and preview evidence with the private manifest.

### Checks by article type

Complete the row for the declared kind and any other applicable rows. Record evidence for each.

| Kind | Required validation |
| --- | --- |
| `tutorial` | Follow the instructions from a clean start, verify intermediate outputs and exercise a likely failure case. |
| `derivation` | Independently reproduce key transitions, verify theorem conditions and test a limiting or counterexample case. |
| `paper-review` | Verify the exact paper version and corrections, trace claims to tables or sections and assess baseline comparability. |
| `experiment` | Reconcile run records with aggregates, check split leakage and controls, and reproduce a representative result. |

## Before public transfer and deployment

- [ ] Anant Kumar explicitly approved publication of this exact candidate and its assets. The private record identifies the revision, hashes, scope, date and any timing constraints.
- [ ] Only approved files were copied. Hashes match and the full diff, including new files, has been inspected before staging.
- [ ] Explicit authorization covers the intended commit, push and deployment steps. Check each authorization before its operation and confirm automation triggers.
- [ ] Resolve renderer differences under the [change rules](PUBLISHING_WORKFLOW.md#rendering-changes). Confirm the authorized full source commit, build run, artifact ID and verified SHA-256 digest before deployment. Routes, feeds, sitemap, social previews, downloads and search expose only intended material. A rollback target or withdrawal plan is ready.

## After deployment

- [ ] Confirm the live URL, HTTPS, revision, math, figures, code links and discovery surfaces. Record the URL, time, commit, artifact and results privately.
- [ ] Escalate any discrepancy to Anant and follow the [correction and incident process](PUBLISHING_WORKFLOW.md#corrections-and-incidents).
