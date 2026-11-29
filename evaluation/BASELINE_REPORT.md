# Local MiniLM + CLIP feasibility and integration

Run date: 2026-11-28. Source repository: wlin29-brown/lost-item-finder, commit 552b54d.
All inference ran locally on CPU. No paid or remote inference API was used.

## What was actually tested

1. 26 manually authored lost/found text listings, adapted from the earlier demo to the partner's category schema. Validation and test each contain four matched queries and two no-match queries. Labels are never passed to the encoder or production ranker.
2. 60 real photographs from COIL-20: 20 physical objects at three views (0, 30, 90 degrees). Query photographs use 0/90 degrees, gallery photographs use 30 degrees. No identical query/gallery image files.
3. CLIP image→text and text→image retrieval using manually written English descriptions based on an inspected contact sheet. These are NOT generated captions or artificial image vectors.
4. Validation uses odd-numbered COIL object identities; test uses even-numbered identities. Each split withholds its last two object identities from the gallery to test no-match behavior. Repeated views of an object stay in the same split. Queries across views/directions are correlated, not independent samples.

COIL source: [Columbia Object Image Library](https://www.cs.columbia.edu/CAVE/software/softlib/coil-20.php).
Citation: S. A. Nene, S. K. Nayar and H. Murase, "Columbia Object Image Library (COIL-20)," Technical Report CUCS-005-96, February 1996.
Downloads stay in ignored .cache/public-demo directories; the preparation script reproduces them.

## Held-out results

Thresholds were selected on validation by maximum candidate-level F1@3, preferring lower no-match false positives and then a higher threshold on ties. They were not adjusted after inspecting test results.

| Experiment | Threshold | Test positive / no-match queries | Recall@3 after threshold | Recall@3 before threshold | MRR before threshold | No-match FPR | Candidate precision |
|---|---:|---:|---:|---:|---:|---:|---:|
| MiniLM text + metadata | 0.80 | 4 / 2 | 0.50 | 1.00 | 0.875 | 0/2 | 0.50 |
| CLIP text + metadata comparison | 0.86 | 4 / 2 | 1.00 | 1.00 | 1.000 | 0/2 | 1.00 |
| CLIP image, different viewpoints | 0.78 | 16 / 4 | 0.75 | 0.875 | 0.900 | 0/4 | 1.00 |
| CLIP cross-modal, both directions | 0.24 | 24 / 6 | 0.958 | 1.00 | 0.951 | 2/6 | 0.742 |

Raw report: `results/feasibility.json`, including all per-query scores, predictions and ground truth.

## What these results support

The local models are operational and useful for candidate suggestions. The image-only ↔ text-only edge case works with no metadata: CLIP's paired encoders provide nonzero, relevant cross-modal scores. The full Node/Python HTTP chain and frontend can use these models without cloud inference.

The experiment does NOT establish that MiniLM is better than CLIP text. CLIP text performed better on this tiny set. The requested MiniLM + CLIP architecture is integrated, while the CLIP-text baseline remains reproducible for future comparison.

MiniLM retrieved all four relevant test objects before thresholding but the validation-selected 0.80 threshold discarded two. This is evidence of unstable calibration on a small dataset, not evidence that all text matches are reliable. A wrong black-earbud candidate outranked the correct white-earbud item. Do not silently lower thresholds based on these held-out examples.

Cross-modal false positives included confusing a handled teacup with a handleless cup description. Broad semantic compatibility is not physical-object identity. These scores must never automatically prove ownership or close a listing.

COIL images are grayscale turntable objects with controlled backgrounds. They are stronger evidence than synthetic shapes, but they do not establish performance on campus photos, clutter, lighting variation, similar products, multilingual descriptions or private user photos. The text_image fusion profile and mixed-profile ranking need a separate real-world validation set. No claim of calibrated probabilities is made.

## Runtime

Initial feasibility run: 47.01 seconds for loading both models and encoding 106 listings, including 60 images; model initialization accounted for 42.01 seconds. Repeating the same batch within the same process took 0.071 seconds because embeddings were cached. Warm cache timing does not represent unseen-photo inference latency.

The separate integration HTTP run loaded the models and handled its first query in about 20.29 seconds. Startup varies with OS and file cache state. The worker is persistent, so models are not reloaded on every Find Matches request. Both models fit and run on this machine's CPU; memory usage was not formally benchmarked.

## Integration scope

The partner repository was a starter skeleton: matching/auth/database were TODOs, and there was no package manifest or server entry point. This change adds a working local demo, scoring service, protected route adapter, Python worker, frontend service and results component. The existing listing schema and keyword search are retained.

Real Firebase credentials, Firestore storage and publishing/upload workflows remain the partner's integration tasks. An injected Firebase verifier and visible-listing repository are supported; the non-demo server rejects requests until real authentication is wired. No changes were pushed upstream.

## Completed verification

- 26 TypeScript/Vitest tests passed: scoring, metadata, missing evidence, mixed-profile ordering, authorization, ownership, HTTP responses, original partner search and baseline tests.
- 3 Python tests passed: storage-root confinement, image byte limit, redirect rejection.
- Real-model HTTP integration smoke passed: text retrieval, both image-only/text-only directions, empty results, unreadable-image handling. Report: `results/integration-smoke.json`.
- 2 Playwright/Chrome browser tests passed: the Find Matches UI with real models and the backend-error state. Screenshot: `results/browser-matching.png`.
- TypeScript type checking and Vite production build passed; git diff whitespace check passed.
