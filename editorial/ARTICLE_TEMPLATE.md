# Article template

Copy the contents of the block into the authorized private repository `mylogits-ai/editorial`. Replace placeholders and remove irrelevant sections. Use Markdown by default and MDX only for reviewed interactive components. The layout supplies the title as the sole level-one heading.

Choose one kind from `tutorial`, `derivation`, `paper-review` or `experiment`. Follow the [metadata contract](../docs/ARCHITECTURE.md#article-metadata). Uncomment optional fields only when applicable. Use both series fields together. Record the actual technical review date and planned publication date before approval. Preserve the original publication date and supply an update date for substantive revisions. Reading time is computed automatically. Keep private notes, review records and approval status outside the article.

````markdown
---
title: "<specific question or result>"
summary: "<one sentence describing the reader’s outcome>"
author: "<verified byline>"
slug: "<stable-lowercase-slug>"
kind: "<kind>"
category: "<primary category>"
topics: ["<approved tag>"]
difficulty: "<beginner, intermediate or advanced>"
prerequisites: ["<skill or concept>"]
published: "<YYYY-MM-DD>"
reviewed: "<YYYY-MM-DD>"
# updated: "<YYYY-MM-DD>"
# series: "<series name>"
# part: 1
# cover: {path: "<image file>", alt: "<description>"}
# resources:
#   - {label: "<download name>", path: "<file>"}
---

## The question

What problem are we solving? Give a motivating example, prerequisites and scope.

## Setup and notation

Define assumptions, symbols, dimensions, units and the smallest useful example.

## Derivation or method

Build the argument step by step. Explain each important transition and cite its basis.

## Worked example

Check a concrete case. Include a diagram with alt text, a caption and source credit
where useful. Explain what a reader can learn without operating the visualization.

## Implementation and validation

Provide runnable code or link the approved implementation. Specify the environment,
inputs, run command, checks, tolerances and verified output.

## Paper assessment

Identify the paper and version. Explain the authors’ claim, evidence, assumptions,
alternative explanations and the limits of independent verification.

## Experiment and results

State the hypothesis, baseline, controlled changes, dataset, splits, metric and budget.
Report only verified measurements, run counts, variability and relevant failures.
Link approved reproduction materials and explain any restrictions.

## Limitations and takeaways

What follows from the evidence? Where might the method fail? What remains open?

## Credits and disclosures

Credit collaborators and assets. Disclose relevant interests and assistance.

## References

List each cited source with authors, title, year, version, stable link and locator.

## Corrections

For a revision, give the date, change and effect on the conclusion.
````

Use the [style guide](STYLE_GUIDE.md) while writing and the [review checklist](REVIEW_CHECKLIST.md) before requesting approval.
