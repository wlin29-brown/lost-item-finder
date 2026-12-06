# CLIP with explicit detail conflicts: second evaluation

Run date: 2026-11-28. The model remains local CPU OpenCLIP `ViT-B-32 / laion2b_s34b_b79k`.
The addition is a local TypeScript rule system, without an LLM, remote API, or CLIP retraining.

## Findings

On the original difficult-text test set, no-match false positives fell from 11/12 to 0/12, while correct-match recall remained 12/12.
Across 36 new scenarios from six categories, recall remained 16/18. False positives on explicitly distinguishable absent items fell from 4/12 to 0/12.
All six deliberately indistinguishable absent objects with identical descriptions still produced false positives.

Explicit conflict checks reduce some CLIP errors, but do not reliably confirm physical identity or establish a real-world zero false-positive rate.
Earlier test failures informed this design, so the old set is now a regression set. The new authored set is not an external blind benchmark either.

## Implementation

```text
Text / images -> local CLIP encoders -> content similarity and metadata score
Text descriptions -> explicit-detail rules -> comparable-attribute conflicts
Base score - conflict penalty -> existing profile threshold -> ranked results or no match
```

`backend/src/matching/detailEvidence.ts` uses a bounded English vocabulary and patterns to extract:

- Explicit brands and selected aliases, including Apple/AirPods, Samsung/Galaxy Buds, Sony, and Canon.
- Component-specific colors: body, sticker/pattern, case, strap, lining, zipper, hood, handle, cap, cable, and dial.
- Known sticker/pattern subjects and explicit absence of stickers; aliases include moon/crescent, bike/bicycle, and rabbit/bunny.
- Explicit sizes, initials, and USB-C/micro-USB/Lightning connector standards.

A conflict requires one unambiguous value on each side for the same attribute, with different values.
A blue body and red cap do not conflict; a blue cap and red cap do.
Missing attributes do not incur penalties. Multiple colors/brands and uncertain statements such as "maybe" or "or" are not used as definite conflicts.
Unknown vocabulary, unsupported languages, complex references, and details visible only in photographs are not guessed.
This is not a full parser: it can miss attributes or attach them to the wrong component. Stickers and accessories can also change over time.

The existing profile thresholds remain unchanged:

```text
text=0.78, image=0.82, text_image=0.80, cross=0.32
penalty = min(0.40, 0.20 x number of explicit attribute conflicts)
score = max(-1, baseScore - penalty)
```

Sticker color and subject can count as two conflicts, but the total penalty is capped at 0.40.
This is an interpretable heuristic, not a probability model assuming independent attributes.
Agreement does not boost scores; missing details do not reduce them.
With fixed thresholds, the rules can only retain or reduce recall, not recover candidates already rejected by CLIP.

`RankedMatch` includes `baseScore`, adjusted `score`, and `detailEvidence` with compared attributes, penalty, and source evidence.
A real HTTP example compares green-dinosaur AirPods against blue-whale AirPods: base score 0.8386 minus two conflicts totaling 0.40 yields 0.4386, below 0.78, so no match is returned.

## Parameter selection and isolation

- Only reference and difficult-text validation queries were used: 16 positive and 14 absent.
- Candidate penalties were 0, 0.04, 0.08, 0.12, 0.16, 0.20, 0.24, 0.28, 0.32, and 0.40, with the cap fixed at 0.40.
- Selection allowed at most a five-percentage-point validation recall decrease, then maximized candidate F1. Ties favored fewer false positives and then a smaller penalty.
- The selected penalty was 0.20 per conflicting attribute. Validation recall stayed 15/16, no-match false positives fell from 8/14 to 4/14, and precision rose from 51.7% to 75.0%.
- Neither regression test nor new diagnostic results selected this parameter; rules were not revised again in response to this run's test failures.
- The evaluation contained 364 inputs, 80 photographs, 496 retrieval scenarios, and 8,208 candidate pairs. All images were readable and all embeddings passed 512-dimensional checks.
- `detail-aware.json` records SHA256 fingerprints for the extractor, datasets, and thresholds used in that historical run.

## Regression results

Recall@3 is measured after threshold filtering. No-match false positives are query-level; precision is candidate-level.

| Suite | Recall: CLIP -> rules | No-match false positives: CLIP -> rules | Precision: CLIP -> rules |
|---|---:|---:|---:|
| Original text reference | 4/4 -> 4/4 | 0/2 -> 0/2 | 80.0% -> 80.0% |
| Difficult same-category text | 12/12 -> 12/12 | 11/12 -> 0/12 | 38.7% -> 85.7% |
| Image to image | 19/30 -> 19/30 | 1/30 -> 1/30 | 90.5% -> 90.5% |
| Image/text cross-modal | 9/40 -> 9/40 | 1/40 -> 1/40 | 81.8% -> 81.8% |
| Text and images on both sides | 24/30 -> 24/30 | 0/30 -> 0/30 | 100% -> 100% |

Image and cross-modal results are unchanged because these rules do not extract attributes from photographs.
Two difficult-text positive queries still return an incorrect charger or jacket alongside the correct object.
Missing cable color or an unrecognized lining description receives no penalty, so precision remains below 100%.

## New diagnostic set

`fresh-details.json` covers cameras, mice, suitcases, helmets, speakers, and shoes, with three candidates per category.
Each category has two positive paraphrases, one partial-description positive, two explicitly different absent objects, and one different physical object with an identical description.

| Subset | CLIP-only | With detail rules |
|---|---:|---:|
| Positive paraphrase recall | 12/12 | 12/12 |
| Partial-description recall | 4/6 | 4/6 |
| All-positive recall | 16/18 (88.9%) | 16/18 (88.9%) |
| Explicitly distinguishable absent false positives | 4/12 | 0/12 |
| Identical-description absent false positives | 6/6 | 6/6 |
| All-absent false positives | 10/18 | 6/18 (33.3%) |
| Returned-candidate precision | 57.1% | 72.7% |

Partial camera and shoe descriptions remain below the original CLIP threshold in both methods.
Indistinguishable cases intentionally label a different physical object despite identical input descriptions.
A larger model cannot recover information that is absent; extra photographs, engraving/serial numbers, or confirmation from the holder are needed.
The template-like diagnostic set does not establish equivalent gains for arbitrary English or natural user descriptions.

## Stronger candidates not tested in this round

| Candidate | Local / API | Role | Cost and limitation |
|---|---|---|---|
| Qwen3-VL-Reranker-2B | Local weights; Python `Qwen3VLReranker.process` or local service | Jointly compares candidate and query text/images | Per-pair inference costs more; relevance scores are not physical-identity probabilities |
| Qwen3-VL-8B-Instruct | Local weights; Transformers multimodal generation | Reports compatible/conflicting/unknown details with evidence | Higher memory and latency; may misread text or invent details |
| Gemini multimodal API | Remote API; `client.interactions.create` with structured JSON | Multimodal detail verification | Requires credentials, sends inputs remotely, and incurs service fees; not called in this round |
| SigLIP 2 So400m | Local weights; Transformers `AutoModel` image/text features | Alternative candidate embeddings | Similarity alone does not guarantee detail-conflict or no-match rejection |

References: [Qwen reranker](https://huggingface.co/Qwen/Qwen3-VL-Reranker-2B), [Qwen3-VL-8B](https://huggingface.co/Qwen/Qwen3-VL-8B-Instruct), [Gemini image understanding](https://ai.google.dev/gemini-api/docs/image-understanding), [Gemini structured output](https://ai.google.dev/gemini-api/docs/structured-output), [SigLIP 2](https://huggingface.co/google/siglip2-so400m-patch14-384).

A proposed next experiment is broad CLIP Top-20 recall followed by multimodal detail verification and separately calibrated rejection.
Try structured Qwen3-VL-8B verification first, or the 2B reranker with fewer resources; a remote API avoids local large-model deployment.
These are capability-based engineering proposals, not measured improvements on this dataset.

Do not first discard low-scoring cross-modal candidates using the existing 0.32 threshold: the verifier cannot recover removed objects.
Supply original text/images, not only vectors, and do not reuse cosine thresholds as large-model thresholds.
Verification should report each side's values and evidence with compatible/conflict/unknown states. An invisible sticker is unknown, not absent.
Independent campus samples, natural descriptions, low light, occlusion, and same-product/different-object negatives are needed.

## Reproduction and verification

```powershell
npm run matching:evaluate-details
npm test
npm run build
npm run matching:smoke
npm run test:e2e
npm run dev
```

`matching:evaluate` retains the CLIP-only baseline with rules disabled.
Both evaluators share `scripts/matchingDataset.ts` so candidates and labels remain aligned.
The detail evaluator writes `results/detail-aware.json` and `results/detail-policy.json`, without automatically changing runtime configuration.
Runtime penalties are in `backend/src/matching/detail-calibration.json` and matched the validation recommendation.

At this stage, 43 TypeScript tests, real HTTP smoke, three browser tests, and the build passed.
Coverage includes component colors, brands versus fruit stickers, aliases, unknown/uncertain/negative statements, missing modalities, false-match rejection, and correct-match retention.
The AirPods demos retain the blue-whale paraphrase and reject the absent green-dinosaur item.

One local run took about 14.47 seconds to encode 364 inputs including loading, plus 0.32 seconds for all 8,208 pairs' similarity, metadata, and detail calculations.
The latter is not isolated rule overhead or a stable latency guarantee. Larger-model performance was not measured in this round.
