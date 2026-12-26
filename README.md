# MyLogits

MyLogits is an independent technical publication for readers who want to derive a result, implement it and understand where it fails. It covers mathematical foundations, machine learning, deep learning, large language models and multimodal AI.

**Founder and editor-in-chief** Anant Kumar  
**Planned domain** [mylogits.com](https://mylogits.com)  
**Repository** [mylogits-ai/mylogits-ai.github.io](https://github.com/mylogits-ai/mylogits-ai.github.io)

Articles will connect first-principles explanations with diagrams, interactive models and reproducible Python or PyTorch examples. Paper reviews will separate the authors’ claims from our assessment. Original experiments will document controls, uncertainty and limitations.

## Current status

Consult [project state](PROJECT_STATE.md) for the active milestone, permissions and transition criteria. The local site uses Astro, Markdown and MDX, TypeScript, Shiki and KaTeX. Pagefind remains deferred. Read the [release runbook](docs/RELEASE.md) before considering any Git or hosting operation.

## Project documents

| Document | Purpose |
| --- | --- |
| [README.md](README.md) | Scope and project status |
| [Project state](PROJECT_STATE.md) | Authoritative milestone record |
| [AGENTS.md](AGENTS.md) | Instructions for repository work |
| [Architecture](docs/ARCHITECTURE.md) | Stack assessment, content boundaries and validation |
| [Brand guidelines](docs/BRAND_GUIDELINES.md) | Logo assets, typography, colour and accessibility |
| [Roadmap](docs/ROADMAP.md) | Development phases and completion criteria |
| [Style guide](editorial/STYLE_GUIDE.md) | Standards for evidence, prose, mathematics and code |
| [Article template](editorial/ARTICLE_TEMPLATE.md) | Starting point for private drafts |
| [Review checklist](editorial/REVIEW_CHECKLIST.md) | Evidence required for release |
| [Publishing workflow](editorial/PUBLISHING_WORKFLOW.md) | Approval, transfer, deployment and corrections |
| [Content roadmap](editorial/CONTENT_ROADMAP.md) | Proposed learning sequence |

## Editorial policy

Keep drafts, unpublished research and review discussions private and outside this repository. Please report public errors using the article URL, the disputed passage and public supporting evidence. Keep confidential details out of public issues.

Only Anant Kumar can authorize publication of a specific revision. Anant must explicitly approve licensing decisions for content, assets and software before distribution.

## Local development

From the checkout root or the ZIP’s `source/` folder, use a POSIX shell, Node 24.24.0 and npm 11.6.1. The runtime is recorded in `.nvmrc`. With nvm, use `nvm install` and `nvm use` to select it in the current shell. No credentials, private repository or environment file are required.

```sh
npm ci
npm run dev
```

Open the loopback address Astro prints, normally http://localhost:4321/. Keep the server local. Stop the running server before switching previews. In environments where Astro starts in the background, use `npm run dev -- stop` or `npm run preview -- stop`.

| Command | Result |
| --- | --- |
| `npm run check` | Astro diagnostics and strict TypeScript checks |
| `npm run build` | Generate and validate production-only `dist/` |
| `npm run preview` | Inspect the last production build locally |
| `npm run build:fixtures` | Generate and validate the isolated `dist-fixtures/` |
| `npm run preview:fixtures` | Inspect `/articles/layout-check/` and `/articles/markdown-check/` in the fixture build |
| `npm test` | Run regression tests after the production build |
| `npm run test:browser` | Exercise both builds with local Chrome, including axe and screenshots |
| `npm run verify` | Run checks, both builds, regressions and Chrome tests in order |
| `npm audit` | Refresh dependency audit using the configured registry |

For browser verification install Google Chrome locally. Optional supplementary checks use `npx playwright install firefox webkit` followed by `node tests/engines.mjs`. Run `node scripts/performance.mjs` after browser verification for a local Lighthouse baseline. Use an idle machine and allow loopback ports 4135–4136 and 4145–4147. Browser reports and screenshots go into ignored `review/` directories. They are separate from both web artifacts.

The empty public collection is intentional. Astro may log empty collection warnings. Never copy test content into production or publish preview directories. Use the [architecture](docs/ARCHITECTURE.md) for content paths and the [workflow](editorial/PUBLISHING_WORKFLOW.md) before transferring an approved bundle.

### Foundation refinement checks

Run `npm run verify` with Chrome available. The Chrome suite writes captures under `review/21/after/` and results under `review/21/reports/`. It substitutes an in-memory clipboard to exercise success and denial without overwriting the system clipboard. Run `node tests/engines.mjs` for supplemental browsers. For repeatable local performance sampling, build production first, close other browser tests and run `node scripts/performance.mjs after`. This launches three sequential mobile Lighthouse runs against the current build. The optional `before` label also measures the current build, so use it only with the baseline artifact.
