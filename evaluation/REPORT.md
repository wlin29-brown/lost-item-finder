# CLIP-only: same-category objects and no-match evaluation

> This is the CLIP-only baseline before detail rules were added. See [DETAIL_REPORT.md](DETAIL_REPORT.md) for the subsequent implementation and comparison.

Run date: 2026-11-28. Local CPU inference with OpenCLIP `ViT-B-32 / laion2b_s34b_b79k`.
Text and images pass through the corresponding encoders of the same model, producing L2-normalized 512-dimensional vectors.
MiniLM is no longer loaded, and no remote inference API is used.

**Conclusion: CLIP can retrieve candidates, but similarity alone does not reliably establish physical-object identity.**
In the difficult text set, the correct object ranked first in all 12 positive queries. When that object was absent, the default threshold returned other same-category objects in 11 of 12 queries.
Correct ranking and reliable rejection of absent objects are different tasks.

## Data and protocol

- 460 query scenarios: 230 validation and 230 test; 310 unique input records and 80 real photographs.
- The original text reference set has four positive and two no-match queries per split, retaining the earlier demo for comparison.
- `hard-text.json` contains 12 object categories, split into six disjoint validation and six test categories. Each category has three distinct gallery objects, two positive paraphrases, and two descriptions of absent objects.
- Same-category candidates share dates, locations, and categories, preventing easy metadata-based separation. Differences include color, brand, stickers, wear, size, connectors, and accessories.
- Images come from [Columbia COIL-20](https://www.cs.columbia.edu/CAVE/software/softlib/coil-20.php). The fixed gallery contains 30-degree photographs or manually authored descriptions of all 20 objects. Image queries use 0, 90, and 180 degrees.
- Odd-numbered query objects form validation; even-numbered objects form test. Query identities do not overlap, but both splits share the fixed gallery, so gallery identities are not independent.
- Each COIL query has a correct-object-present and correct-object-removed version. The latter retains 19 distractors, including other cars, wooden blocks, medicine boxes, bottles, vessels, and containers. Cross-modal tests include both directions.
- Fusion uses photographs and manually paraphrased descriptions, rather than independently collected real-user image/text pairs.
- New descriptions, class labels, and splits were written before this evaluation. Thresholds were selected only on validation, without test-based adjustment.
- Multiple views and present/absent pairs are correlated. These are not 460 independent physical-object samples. Each text gallery has only three candidates, making raw Recall@3 permissive; raw Top-1 is also reported.

## Scores and default thresholds

| Evidence | Content score | Default threshold |
|---|---|---:|
| Text on both sides | CLIP text/text cosine | 0.78 |
| Images on both sides | CLIP image/image cosine | 0.82 |
| Text and images on both sides | 0.65 x text/text + 0.35 x image/image | 0.80 |
| Image-only versus text-only | CLIP image/text cosine | 0.32 |

Same-modality evidence takes precedence; cross-modal scores are not added again when same-modality evidence exists.
For non-cross-modal profiles with comparable metadata, the final score is 90% content and 10% metadata. Missing metadata is not penalized.
A shared embedding space does not imply identical cosine distributions across profiles, so thresholds are separate.

Default selection maximizes validation candidate F1, breaking ties by lower no-match false positives and then higher threshold.
The scan covers 0 through 1.01 in steps of 0.01; 1.01 permits rejecting everything.
The text threshold uses combined reference and difficult-text validation data; other profiles use their own stress-test validation splits.
`backend/src/matching/calibration.json` defines a retrieval operating point, not proof of identity.

## Held-out results: default policy

Recall@3 is measured after threshold filtering. No-match FPR is the fraction of queries without a correct candidate that nevertheless return at least one result.
Precision is measured over returned candidates. `sameClassFalsePositiveCandidates` counts incorrect same-category candidates, not false-positive queries.

| Test suite | Positive / absent queries | Raw Top-1 | Recall@3 | No-match false positives | Candidate precision | Wrong same-category candidates |
|---|---:|---:|---:|---:|---:|---:|
| Original text reference | 4 / 2 | 100% | 100% | 0/2 | 80.0% | Not labeled |
| Difficult same-category text | 12 / 12 | 100% | 100% | 11/12 (91.7%) | 38.7% | 19 |
| Image to image | 30 / 30 | 83.3% | 63.3% | 1/30 (3.3%) | 90.5% | 2 |
| Image/text cross-modal | 40 / 40 | 75.0% | 22.5% | 1/40 (2.5%) | 81.8% | 2 |
| Text and images on both sides | 30 / 30 | 100% | 80.0% | 0/30 | 100% | 0 |

These are not directly comparable distribution-level improvements or regressions against the earlier report: this run adds hard negatives, a larger fixed gallery, wider viewpoint changes, and different threshold-selection data.
Unfiltered Recall@3 is 90% for images, 95% for cross-modal retrieval, and 100% for fusion; threshold rejection introduces additional misses.

### Examples

- White AirPods with a green dinosaur sticker versus white AirPods with a blue whale sticker score 0.8386, above the text threshold of 0.78. Similar overall descriptions outweigh the identifying sticker difference.
- Black Galaxy Buds in a yellow case versus a purple case score 0.8556 and are returned.
- After removing the correct cup, its 180-degree photograph scores 0.8377 against another bowl, exceeding the image threshold of 0.82.
- After removing the correct round container, its description scores 0.3294 against a different container with holes in its lid, exceeding the cross-modal threshold of 0.32.

## Conservative operating point

A second preimplemented selection policy requires validation no-match FPR at most 10%, then maximizes F1.
It selects text=0.93, leaving the other thresholds unchanged, in `calibration-conservative.json`.
This is a validation constraint, not a guarantee for test or future data.

| Text test suite | Threshold | Recall@3 | No-match false positives |
|---|---:|---:|---:|
| Difficult text, default | 0.78 | 12/12 (100%) | 11/12 |
| Difficult text, conservative | 0.93 | 2/12 (16.7%) | 0/12 |
| Original reference, conservative | 0.93 | 0/4 | 0/2 |

Raising the threshold reduces returned results without solving object identity.
The default retains the F1 retrieval policy and reports its false positives explicitly.
To use the conservative policy, inject it into the service:

```typescript
import conservative from "./matching/calibration-conservative.json";
const service = new MatchingService(repository, encoder, conservative);
```

A subsequent direction is CLIP candidate retrieval followed by checks for color, brand, stickers, and engraving conflicts, or requests for additional identifying evidence.
This run remains CLIP-only and does not mix in unevaluated models.

## Verification and reproduction

```powershell
npm run matching:evaluate
npm test
npm run build
.\.venv\Scripts\python.exe -m unittest discover -s backend/python -p 'test_*.py' -v
npm run matching:smoke
npm run test:e2e
```

- 33 TypeScript tests passed, including seven new scoring/evaluation tests for same-category distractors, removed correct candidates, indistinguishable evidence, cross-modal rejection, and metrics.
- Three Python storage tests passed. Real CPU evaluation checked 512-dimensional unit vectors, readable images, and removal of the old dual-text fields.
- Real HTTP smoke and two browser tests passed, covering results, threshold rejection, no matches, bad images, and service failures.
- The earlier duck image-to-text demo scores about 0.3111 and the car text-to-image demo about 0.2875. Both are below the new cross-modal threshold of 0.32, so these correct candidates are rejected. Tests preserve these misses rather than lowering thresholds to make examples pass. The duck still returns its corresponding photograph.
- Model loading took about 7.02 seconds. Initial encoding of 310 records including loading took about 15.72 seconds; a cached repeat took about 0.166 seconds. These are single-run observations affected by disk cache, CPU, and input size.

Full query results and both policies: `evaluation/results/clip-only.json`.
Suggested thresholds: `evaluation/results/thresholds.json`; evaluation does not overwrite runtime configuration.
Earlier MiniLM + CLIP results remain in `BASELINE_REPORT.md`, `results/baseline-minilm-clip.json`, and `results/feasibility.json`.

Text context is limited to 77 tokens including special tokens; longer descriptions are truncated.
Grayscale laboratory photographs, authored descriptions, small samples, and the shared gallery limit generalization. Mixed-profile ranking has not received independent large-scale validation.
