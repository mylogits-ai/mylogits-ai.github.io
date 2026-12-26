# Technical architecture

**Status** Static foundation implemented locally. Manual release workflows are prepared locally. Live hosting remains disabled.

## Two workspaces

1. The separate private repository `mylogits-ai/editorial`, governed by its own instructions, holds drafts, research, review evidence and private previews. Test candidates there with the same pinned renderer used for public builds. Keep private material out of external services unless Anant authorizes that use.
2. This public repository holds site code, governance documents and explicitly approved publication files. After [editorial approval](../editorial/PUBLISHING_WORKFLOW.md), copy an allowlisted release bundle without private history. Compare its file hashes with the private approval record.

The public build must have no credentials for the private workspace. Keep governance files outside content collections and static assets. Reject unknown content paths and unexpected output files. These checks can catch mistakes during review. They cannot undo a public push.

## Stack decisions

| Choice | Recommendation and trade-off |
| --- | --- |
| Astro | Keep static generation for articles, series and indexes. Use [content collections](https://docs.astro.build/en/guides/content-collections/) for build-time validation. Load client code only for features that need it. |
| Markdown and MDX | Prefer [Markdown](https://docs.astro.build/en/guides/markdown-content/) for portable prose. Enable MDX for reviewed components only. Treat MDX imports and expressions as executable code and inspect changes before building. |
| TypeScript | Enable strict checks for layouts, collections and visualizations. Run type checking separately from site generation. Validate external data at runtime. |
| KaTeX | Parse math with remark-math and render with rehype-katex at build time. Include local styles and fonts, retain MathML, disable trusted commands and fail validation on unsupported input. Test [KaTeX options](https://katex.org/docs/options.html) against representative equations. |
| Pagefind | Index rendered HTML after generation using [Pagefind](https://pagefind.app/docs/). Scope indexing to article bodies, exclude navigation and test technical terms. Defer the search interface until multiple articles exist. |
| GitHub Actions | Separate read-only checks from privileged deployment. Pin actions to reviewed commit hashes. Keep secrets and write permissions out of pull request jobs. |
| GitHub Pages | Use [a custom workflow](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) for static hosting. No server runtime is required. Reassess hosting if authenticated features or server-side computation become necessary. |

## Content contract

Paths are relative to the project root.

- Keep approved articles in `src/content/articles/<slug>/index.md` or `index.mdx` with reviewed figures alongside. Reserve `public/` for files intended to be served verbatim. Keep reusable components in `src/components/`.
- Serve stable URLs at `/articles/<slug>/`. Derive navigation, topic pages, RSS, sitemap and canonical links from the same validated records. Use the confirmed production origin and test paths at the domain root. Keep approval evidence private.
- Give every interactive figure a static equivalent and keyboard controls. Run small deterministic examples locally in the browser. Publish approved Python code and environment specifications separately from the browser runtime. Avoid shipping model weights or raw datasets.

## Article metadata

This contract governs release candidates and public articles. Use the [template](../editorial/ARTICLE_TEMPLATE.md). Reject unknown keys and unresolved placeholders. Required strings are nonblank.

| Field | Presence | Validation |
| --- | --- | --- |
| `title`, `summary`, `author` | Required | Strings giving the headline, reader outcome and verified byline |
| `slug` | Required | Unique, matches the directory and `^[a-z0-9]+(-[a-z0-9]+)*$` |
| `kind` | Required | One of `tutorial`, `derivation`, `paper-review`, `experiment` |
| `category` | Required | One primary category from the vocabulary below |
| `topics` | Required | Nonempty list of distinct approved topic tags |
| `difficulty` | Required | `beginner`, `intermediate` or `advanced` |
| `prerequisites` | Required | List of specific skills or concepts, empty list if none |
| `published` | Required | Original publication date, planned before release and preserved thereafter |
| `reviewed` | Required | Date of last completed technical review, independent of editorial approval |
| `updated` | Optional | Required for substantive revisions after first publication, on or after `published` |
| `series`, `part` | Optional together | Canonical series name and positive integer, unique as a pair |
| `cover` | Optional | Object with local `path` and descriptive `alt` |
| `resources` | Optional | Nonempty list of objects with a descriptive `label` and unique local `path` |

Use quoted ISO calendar dates (`YYYY-MM-DD`). Review must be complete by the release date. Reject future review dates. For a revision, verify that review covers the actual changes. Resolve each asset path inside the article directory and require a matching approved file. Compute reading time at build from prose word count divided by 200, rounded up to at least one minute. Exclude code, math and markup. Do not accept a reading-time field.

### Categories and tags

Research Lab is a separate curated section. The approved category identifiers in display order are `mathematics`, `machine-learning`, `deep-learning`, `llms` and `multimodal-ai`. Choose by the main learning objective. Use `topics` as the only tag list, with lowercase hyphenated identifiers such as `softmax` and `cross-entropy`. Reuse existing terms and normalize synonyms. Anant approves vocabulary additions, merges and renames. Maintain one vocabulary in the shared schema, check existing articles on changes and preserve old index URLs through redirects.

## Proposed pipeline

1. Pin Node, the package manager and dependencies with a lockfile. Use a clean, frozen install. Maintain a separate pinned Python environment for executable examples.
2. Run schema, type, link, reference, math and unit checks. Test Markdown and MDX with a common fixture covering equations, code, citations and figures. Verify malformed input fails. Run small CPU examples in isolation and verify expensive runs privately.
3. Build static HTML, then generate the search index when enabled. Inspect routes, downloads, metadata, feeds, source maps and search results against the expected public inventory. Smoke-test narrow screens, keyboard use and reading without JavaScript.
4. After authorization, deploy the checked artifact from a reviewed commit through a manually triggered workflow. Limit Pages write and identity token permissions to deployment. Verify the deployed revision, HTTPS, canonical URLs and assets. Retain a known-good approved artifact for rollback.

## Maintenance and recovery

Review dependencies monthly and triage urgent advisories promptly. Assign the maintainer to check release notes, compatibility and licensing, update pins and locks together, and rerun the fixture suite. Apply [rendering reassessment](../editorial/PUBLISHING_WORKFLOW.md#rendering-changes) before release. Keep the last working lock and artifact available for rollback.

Before relying on either repository, designate a backup owner and approve storage, access and retention. Keep independent encrypted backups of repository history, private evidence, manifests, external research files and approved release artifacts. Separate private and public access. Back up after releases and at least weekly. Test restoration quarterly in isolation, verify hashes and record failures privately.

## Decisions before launch

Confirm private storage and access, code and content licensing, dependency versions, DNS ownership, apex and www behavior, and available branch and deployment protections. Prefer the apex domain as canonical. Keep deployment manual even if additional reviewer controls are unavailable. Test domain changes separately from article releases.

## Local implementation boundaries

Only the production command reads approved entries under `src/content/articles/` for the production artifact. The fixture command selects `tests/fixtures/` instead. Separate Astro cache and output directories keep them independent. The development server also uses the public collection by default. Restart it after structural content changes. An empty collection omits the article route and its mathematical font bundle.

The preflight in `scripts/content.mjs` enumerates files before Astro loads content. Reject symlinks, unknown files, duplicate slugs and unlisted assets. Each article directory contains one index plus declared local resources or a cover. Resource names are flat. Use absolute site paths for internal links and HTTPS for citations. Display reviewed inline graphics through approved public assets. Add new asset types deliberately.

Treat all MDX as reviewed executable code. The syntax check permits registered imports, validated instances and attribute-free figure and caption elements. It rejects arbitrary expressions. Expand that list only after component review. The check is defense in depth. It cannot make untrusted builds safe. No private repository, API token or editorial record is required. Run only on reviewed trees. Never supply credentials to either build.

The metadata schema and preflight are reused for both collections. The site derives article links, lists, RSS and sitemap entries from those collections. Research Lab remains empty pending explicit curation. Topic changes require editorial approval in the shared model. Human review remains responsible for the truth of review dates and whether a change requires a revision date.

After rendering, the inventory check verifies routes, assets, HTML links, anchors, discovery metadata and fixture exclusion. A failed check blocks use of the output. Any future authorized release must follow the [publishing workflow](../editorial/PUBLISHING_WORKFLOW.md). See the [release runbook](RELEASE.md) for workflow gates.

## Reviewed article interactions

The registry in `src/lib/reviewed.mjs` maps component names to exact default imports and required literal attributes. Each article gets its own validation state. Only the existing synthetic Demo is registered. Use the canonical import once before use, followed by standalone self-closing instances. Do not allow aliasing, dynamic properties, expressions, arbitrary children, spreads or handlers. An instance key starts with a lowercase ASCII letter, is at most 20 characters and otherwise uses lowercase letters, digits and hyphens. Keys must be unique across the article.

For any proposed addition, review source and dependencies before extending the registry. Document each permitted value, prefix DOM identifiers by component, and bind labels and outputs to the correct controls. Initialize each root once from a small shared script and scope state and selectors to that root. Require a keyboard path, visible focus, an announced result, a static explanation and a multiple-instance regression. A registry entry grants no publication authority.

In Markdown and MDX escape literal dollar signs as `\$`, especially when quoting more than one price. A lone numeric price in prose is accepted. Paired raw dollar signs are math delimiters. Code spans and fenced code preserve literal source. Math is parsed and checked by KaTeX before rendering.

Generated resource checks parse responsive candidates and CSS references relative to their containing file. Local fragment references and bundled WOFF2 data do not initiate file requests. Representative browser sessions additionally block and record non-loopback requests. These checks complement the future [release workflow](../editorial/PUBLISHING_WORKFLOW.md). An independent publication.json check in the production content configuration enforces the exact file inventory.


## Shared editorial interface

The versioned source of category and topic identifiers is `src/lib/model.mjs`. The groups provide starting points for choosing a subject, and a topic may cross category boundaries. The shared field object omits all release dates. Only the full strict schema can enter production. The private system validates additional workflow fields separately, uses the registered MDX components and imports only an explicit, fingerprinted subset of this renderer in isolation.

The preview prop belongs to layouts only. Article metadata cannot activate it. The normal site has no draft collection or private path setting. No producer in this repository imports the private repository. Only public, synthetic regression fixtures are allowed here. Reconcile changes to shared code with the private renderer pin and repeat the review before using an updated rendering for approval.
