# Local Qwen3-VL-8B-Instruct: hardware, quality, and latency

> This report records a fixed historical evaluation. The application later added the optional `clip_qwen` mode in `backend/src/matching/hyperparameters.json`; the default remains `clip_rules`. Adding that switch did not change these experimental conclusions.

Run date: 2026-11-28.
The machine runs the Q4_K_M quantized model reliably, but this verification policy should not directly replace CLIP + rules.
Qwen helps with some textual details, while image and cross-modal recall gains come with more false positives.
The experiment did not replace the default matching policy.

## Hardware and runtime

| Item | Configuration / observation |
|---|---|
| CPU | Intel Core Ultra 9 285K, 24 cores / 24 threads |
| RAM | 33,706,221,568 bytes |
| GPU | NVIDIA GeForce RTX 5080, 16,303 MiB VRAM |
| Driver | 621.40 |
| Runtime | Project-local Ollama 0.40.19; existing system Ollama 0.6.1 unchanged |
| Model | `qwen3-vl:8b-instruct`, GGUF Q4_K_M, text and image support |
| Model digest | `70e58e37beb15464e19aa903dedb2cba828b89c0fb186f75ff2738c7347b96eb` |
| Endpoint | `http://127.0.0.1:11435`, local HTTP, cloud disabled |
| GPU execution | Logs show all 37/37 layers offloaded; vision components also use CUDA |
| Memory | Model residency about 6.18 GiB; highest sampled total GPU usage 10,909 MiB, including desktop workloads |
| Stability | 420 verification requests across 140 queries, zero request/format errors, no out-of-memory failure |

Only this quantized version was tested, not original BF16/FP16 weights.
The model package is about 6.2 GB; the portable runtime archive is about 1.7 GB.
Weights, runtime, and caches stay under ignored `.cache`.
Sources: [Qwen model card](https://huggingface.co/Qwen/Qwen3-VL-8B-Instruct), [Ollama instruct package](https://ollama.com/library/qwen3-vl:8b-instruct), [official runtime release](https://github.com/ollama/ollama/releases/tag/v0.40.19).
The runtime download was verified against its official SHA256 list.

## Fixed protocol

The protocol was written to `qwen-protocol.json` before evaluation and was not tuned on the resulting errors.

1. Baseline: CLIP + textual detail rules + existing profile thresholds, returning at most three candidates.
2. Qwen path: retrieve raw CLIP content Top-5 without metadata, rule penalties, or the existing acceptance thresholds; send original text/images for each query-candidate pair to Qwen.
3. Output contains `compatible / different / insufficient`, conflicts, matching details, and a short explanation. Accept only `compatible` with no conflicts, preserve CLIP order, and return at most three results.
4. Temperature 0, seed 42, context 8,192, maximum output 384 tokens, one concurrent request; no cloud inference, training, or fine-tuning.
5. The model receives content without labels, CLIP scores, or rule outputs. Uncertainty, occlusion, viewpoint changes, and grayscale limitations should remain unknown rather than becoming conflicts.

This compares complete policies, not a controlled single-model substitution: the Qwen path also relaxes candidate acceptance.
Recall gains cannot all be attributed to model quality. Every positive target entered Top-5 in this run; remaining misses came from verification or final ranking.

There were 140 queries:
- Difficult text: 24 old validation and 24 old test queries, each with 12 positive and 12 absent cases.
- New detail diagnostics: 36 queries, comprising 18 positives, 12 explicitly distinguishable absent objects, and six distinct objects with identical descriptions.
- COIL-20 subset: 56 queries from objects 6, 12, 16, and 18 at 0/180 degrees against a fixed 20-object 30-degree gallery. This includes 16 image, 24 bidirectional cross-modal, and 16 fusion scenarios, with present/removed target pairs.

Distractors include similar cars, vessels, and bottles. Images are low-resolution grayscale laboratory photographs.
These previously inspected, correlated samples constitute small-scale regression diagnostics, not a blind or real-campus accuracy estimate.

## Quality comparison

Recall is final Recall@3. A no-match false positive means returning any candidate when no correct object exists.

| Suite | CLIP + rules recall | CLIP + Qwen recall | Rules no-match false positives | Qwen no-match false positives |
|---|---:|---:|---:|---:|
| Difficult text, old validation | 11/12 (91.7%) | 12/12 (100%) | 4/12 (33.3%) | 0/12 |
| Difficult text, old test | 12/12 (100%) | 12/12 (100%) | 0/12 | 0/12 |
| New text diagnostics | 16/18 (88.9%) | 17/18 (94.4%) | 6/18 (33.3%) | 6/18 (33.3%) |
| Image to image | 7/8 (87.5%) | 7/8 (87.5%) | 1/8 (12.5%) | 3/8 (37.5%) |
| Image/text cross-modal | 3/12 (25.0%) | 11/12 (91.7%) | 0/12 | 8/12 (66.7%) |
| Text and images on both sides | 8/8 (100%) | 8/8 (100%) | 0/8 | 2/8 (25.0%) |

Returned-candidate precision changes from 85.7% to 100% on old difficult-text test; 72.7% to 73.9% on new text; 77.8% to 53.8% on images; 100% to 33.3% on cross-modal; and 100% to 66.7% on fusion.
Unchanged recall can therefore conceal additional incorrect candidates.

Image-to-text recall rises from 1/8 to 7/8, while absent false positives rise from 0/8 to 4/8.
Text-to-image recall rises from 2/4 to 4/4, while absent false positives rise from 0/4 to 4/4.
Both methods reject all 12 explicitly distinguishable absent text objects and falsely accept all six identical-description objects; these remain in the totals.
Partial-description recall rises from 4/6 to 5/6, but Qwen recovers the camera and shoes while newly rejecting the mouse.

Mechanically pooling all groups gives recall 57/70 to 67/70 and absent false positives 11/70 to 19/70.
These aggregate rates depend strongly on the authored mixture and are not deployment estimates.

## Examples

- Qwen rejects incorrect charger and jacket candidates retained by the rules, improving difficult-text precision to 100%, and recovers some partial-description positives.
- `photo-12-36` and `photo-12-6` show opposite views of the same cup. Qwen treats front-visible lettering that is hidden from the back as an object difference, yet accepts another bowl, `photo-17-6`. The source images were inspected to confirm the viewpoint difference.
- Distinct toy convertibles 6 and 19 are accepted as compatible based on shared open roofs and black wheels. Removing the true car still leaves the other car as a false match.
- A mouse query says "I cannot remember any stickers"; Qwen interprets this as an explicit absence of stickers and rejects the correct star-sticker mouse. Rules remain neutral.
- Qwen accepts a handleless bowl against a description of a handled teacup and includes a handle in its claimed evidence. Instructions not to guess do not guarantee compliance.

Full decisions, conflict explanations, and candidate CLIP scores are retained in `results/qwen-comparison.json`; failures were not selectively omitted.
For the English-only repository cleanup, three explanation strings replace quoted CJK glyphs with their Unicode code-point labels. Numeric results and decisions are unchanged.

## Latency and resources

The first text probe took 52.90 seconds: 27.40 seconds loading and 24.10 seconds initial prompt processing.
The first two-image request took 10.41 seconds. These cold-start costs are separate from warm-query timing.

The 420 new verification requests took 328.46 seconds, about 5 minutes 28 seconds, without reusing prior-run verdicts.
Present/removed scenarios shared 112 already-scored pairs to avoid duplicate inference.
Mean request time was 0.774 seconds per pair, median 0.660 seconds, and P95 1.321 seconds.
Median output decoding was about 141.6 tokens/second, excluding vision preprocessing and prompt processing.

These costs assume precomputed listing embeddings, a loaded model, and serial requests:

| Suite | Rules median | Estimated warm Qwen median | Qwen P95 |
|---|---:|---:|---:|
| Old difficult-text test, three candidates | 1.62 ms | 1.85 s | 2.30 s |
| New text, three candidates | 1.61 ms | 1.65 s | 1.96 s |
| Images, up to five candidates | 13.23 ms | 5.82 s | 6.68 s |
| Cross-modal, up to five candidates | 7.73 ms | 4.27 s | 5.14 s |
| Fusion, up to five candidates | 21.19 ms | 5.85 s | 6.47 s |

Rules timing includes Python-worker cache retrieval and TypeScript scoring, not first-upload end-to-end latency.
Warm Qwen estimates add measured candidate-pair inference times, excluding model loading; reused pairs retain original inference times rather than substituting cache-read speed.
Ollama prompt/KV caching is enabled by default, and fixed group order affects timing.
Shared initial CLIP CPU encoding took 16.97 seconds for 364 inputs, including about 5.15 seconds of model loading.
GPU usage was sampled, not an exact instantaneous peak; higher image resolution, more images, or longer context may require more memory.

## Recommendation

Keep CLIP + rules as the default. Qwen-only final verification worsens image and cross-modal no-match false positives, despite higher recall.
It remains useful for subsequent candidate-verification experiments, especially complex text outside rule coverage.
Future work should distinguish explicit conflicts, visible agreements, and unknown details; handle occlusion and negation; retain reliable rules; and calibrate rejection on new data.
The prompt was not revised and rerun after inspecting these test errors.

## Reproduction and files

Model and runtime are cached locally. At the end of the run the project model was unloaded and its server stopped, with total VRAM returning to about 2,895 MiB. The existing system Ollama was left running.

```powershell
powershell -ExecutionPolicy Bypass -File scripts/startQwenRuntime.ps1
$env:QWEN_RUN_ID = 'fresh-run-01'
npm run matching:evaluate-qwen
Remove-Item Env:QWEN_RUN_ID
powershell -ExecutionPolicy Bypass -File scripts/stopQwenRuntime.ps1
```

A new run ID creates a new verdict cache for fresh inference. Omitting it permits resuming the existing run.
Runtime setup is implemented in `scripts/setupQwenRuntime.ps1`; model weights require an initial download.
Evaluation inputs go only to loopback; no paid inference API is used.
Local request and schema documentation: [Chat API](https://docs.ollama.com/api/chat), [Structured Outputs](https://docs.ollama.com/capabilities/structured-outputs).

- `backend/src/matching/qwenVerifier.ts`: fixed prompt, structured verdicts, loopback restriction, image reading, content cache, and inference timing.
- `scripts/evaluateQwen.ts`: paired policy evaluation, quality metrics, latency groups, and hardware sampling.
- `evaluation/qwen-protocol.json`: predetermined model, candidate count, image subset, and acceptance policy.
- `evaluation/results/qwen-comparison.json`: all 140 queries and 420 pairs, model digest, and data/prompt fingerprints.
- `evaluation/results/qwen-runtime-probe.json`, `qwen-hardware.json`, and `qwen-gpu-evidence.json`: cold-start, hardware, and GPU evidence.

At this stage, 46 TypeScript tests and the production build passed; real text/two-image probes and the full run completed without technical errors.
Default service thresholds and rules were unchanged.
