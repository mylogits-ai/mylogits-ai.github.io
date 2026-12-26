# Technical and editorial style

## Editorial Value and Originality

State what the reader gains beyond the closest existing explanation. Identify that source and distinguish inherited ideas from the article’s contribution. A clearer derivation, an independently checked example, a counterexample or a careful replication can justify publication. A paraphrase alone is insufficient. Reserve priority claims for documented evidence and describe the scope of any literature search.

## Freshness and maintenance

Assign an owner and next review date in the private review record. Recheck version-sensitive tutorials, benchmarks and model comparisons every six months, and stable foundations annually. Reassess sooner after a breaking change, erratum, retraction, failed example or credible reader report.

Verify sources, supported versions, code, figures and conclusions again. Keep historical results tied to their original conditions. Log the outcome privately, including overdue checks. Never advance `reviewed` without completing technical review. Route any public metadata change, correction, warning or withdrawal through the [publishing workflow](PUBLISHING_WORKFLOW.md). Escalate misleading guidance to Anant immediately and hold affected releases until resolved.

## Writing for understanding

State one question and what readers should be able to do by the end. Name prerequisites, then introduce the smallest example that exposes the difficulty. Define terms before using abbreviations. Use descriptive headings, short paragraphs and precise verbs. Explain why each approximation is useful and where it breaks down.

Distinguish a definition, a deduction, an observation and a hypothesis in the prose. Replace claims such as “faster” with the measured quantity, baseline and conditions. Avoid broad conclusions from a single run. Credit contributors and disclose relevant interests and material AI assistance. The named author remains responsible for verification.

## Mathematics

- Define symbols, domains, units, tensor shapes, axis order and indexing conventions. State assumptions before a derivation. Keep notation consistent across equations, figures and code.
- Use inline dollar delimiters for short expressions and double dollars on separate lines for displays. Explain nontrivial transitions and identify any theorem used, including its conditions.
- Check dimensions, boundary cases and a small numerical example. When appropriate, compare a hand derivative with automatic differentiation or finite differences. Explain tolerances and failure cases. A numerical match alone cannot establish a theorem.
- Explain the result in words. Check rendered math for clipping and provide a readable description of complex displays.

## Sources and research papers

Prefer original papers, official documentation and versioned repositories. Place a linked citation beside the supported claim. Give authors, title, year, version and DOI or stable URL in the references. Identify the relevant section, equation, figure or table. Open each source and check that it supports the exact assertion. Quote sparingly and mark quotations clearly.

Separate what the paper reports, what MyLogits reproduced and what the author infers. Examine the task, baseline strength, data leakage, compute budget, statistical uncertainty and plausible competing explanations. State what evidence would change the assessment. Remove unsupported claims or hold the article privately for verification.

## Implementations and experiments

- Start with a minimal runnable Python or PyTorch example. Document input shapes, dtype, device, expected behavior and error conditions. Distinguish pseudocode from executable code.
- Record the code revision, dependency lock, hardware, seeds, data version, preprocessing, splits, run commands and evaluation protocol. Note nondeterminism. Provide a small CPU check when the full run is expensive.
- Define the metric, direction of improvement, baseline and comparison budget before running. For an ablation, isolate the variable or explain confounding factors. State the number of independent runs and how variability was calculated. Report negative results and failed runs relevant to interpretation.
- Keep raw logs private. Trace every published value to a verified source or run. Label synthetic examples and distinguish illustrative data from measurements. Never fabricate missing values.

## Visuals and accessibility

Use diagrams to answer a specific question. Label axes, units, tensor dimensions and direction of flow. Explain the takeaway in a caption and supply meaningful alternative text or a longer description. Avoid color-only distinctions. Provide keyboard operation, visible focus, reduced-motion support and a static explanation for interactive material. Check provenance, permissions and attribution for every reused asset.

For corrections, follow the [publishing workflow](PUBLISHING_WORKFLOW.md). Preserve a visible account of changes that affect interpretation.
