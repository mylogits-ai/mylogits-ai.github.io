# Proposed opening series

These are public-safe topic proposals for editorial review. They carry no publication dates or approval. Keep article development, research plans and findings private under the [publishing workflow](PUBLISHING_WORKFLOW.md).

## Series 1 · From logits to learning

For readers familiar with basic calculus, vectors and Python. Use a small synthetic classification example across the series so readers can compare equations, plots and code.

| Part | Proposed title | Teaching asset and validation |
| --- | --- | --- |
| 1 | What Are Logits? Understanding Softmax from First Principles. | Interactive logits and temperature controls with a static table. Check normalization and common-offset invariance for finite inputs. |
| 2 | Numerically Stable Log-Softmax with the Log-Sum-Exp Trick | Derive log-sum-exp stabilization. Compare implementations against a high-precision reference on ordinary and extreme inputs. |
| 3 | Deriving the Softmax Cross-Entropy Gradient and Checking It in PyTorch | Trace one example through a computation graph. Compare the derivation with PyTorch autograd for explicitly defined targets and reduction. |
| 4 | Training a Linear Classifier in PyTorch — From Loss to Decision Boundary | Visualize a decision boundary and implement a small training loop. Check shapes, reproducibility and behavior on a tiny fixed batch. |

## Series 2 · From vectors to language models

Build on Series 1 and introduce matrix multiplication and tensor indexing as needed.

| Part | Proposed title | Teaching asset and validation |
| --- | --- | --- |
| 1 | Token Embeddings in PyTorch — Lookup Tables and One-Hot Vectors | Trace token IDs through a lookup table. Compare indexing with a one-hot matrix calculation. |
| 2 | Causal Self-Attention — Scores, Masks and Attention Weights | Show scores, masks and weights side by side. Test whether changing a future token affects earlier outputs with dropout disabled. |
| 3 | Reading a Transformer Paper — Evaluating Baselines and Evidence | Review a primary paper selected by the editor. Map a claim to its specific experiment and assess controls and competing explanations. |
| 4 | Designing a Controlled Ablation Study for Transformer Attention | Teach a controlled ablation with matched budgets. Require a reproducible protocol, uncertainty estimates and verified runs before reporting outcomes. |

## Series 3 · Connecting text and images

Proposed title — **Image–Text Embeddings and Contrastive Learning for Cross-Modal Retrieval**. Begin with paired image and text embeddings, then examine contrastive objectives and retrieval evaluation. Use a rights-cleared or synthetic example, an annotated similarity matrix and a manual check of retrieval ranks. Discuss ambiguous matches and dataset limitations before interpreting a metric.

**Suggested first commission** Start with Series 1, Part 1. It introduces the publication’s name and provides a compact test of equation rendering, accessible interaction and numerical checks. Commission later articles only after reviewing prerequisites, evidence availability and compute requirements.
