# GB10-compatible PyTorch runtime: DGX Spark revalidation

**Validation date:** 2026-08-01  
**Hardware:** NVIDIA DGX Spark, ARM64, NVIDIA GB10, driver 580.159.03  
**Host OS:** Ubuntu 24.04.4 LTS  
**Ticket:** [Revalidate the GB10-compatible PyTorch runtime on a DGX Spark](https://github.com/mattquayle/ai-builders-path/issues/26)

## Result

The focused runtime passes every acceptance condition:

```text
Python: 3.12.3
PyTorch: 2.12.1+cu130
PyTorch CUDA: 13.0
Transformers: 4.57.6
GPU: NVIDIA GB10
Device capability: (12, 1)
Compiled architectures: ['sm_80', 'sm_90', 'sm_100', 'sm_110', 'sm_120']
Synchronized CUDA tensor sum: 10
```

The PyTorch 2.9.1 maximum-capability warning is gone. After two small script updates,
all first-prompt, changed-prompt, forced-offline, and recreated-environment runs
completed with **zero bytes on stderr**. Both exact model revisions remained on
`cuda:0` and retained their prior response behavior.

The tested runtime is suitable for the subsequent human workflow choice. No driver,
host CUDA Toolkit, container, nightly wheel, or source build was added or changed.

## Runtime installation

Both candidates use project-local Python 3.12 environments generated from exact
`uv.lock` files and the explicit PyTorch CUDA 13.0 index.

```text
Resolved packages: 46
Cold uv sync: 34.25 seconds
Environment size: 4.6 GB
Cached second-workspace sync: 0.16 seconds
Environment recreation from retained cache: 0.14 seconds (Qwen), 0.16 seconds (SmolLM2)
```

Compared with the PyTorch 2.9.1 baseline, the environment is about 0.2 GB larger
(4.6 GB versus 4.4 GB). The measured cold sync was faster on this run (34.25 seconds
versus approximately 60 seconds), but network timing is variable and should not be
presented as a version-level speed improvement.

The exact tested project definitions, locks, and scripts are preserved beside this
report under `gb10-pytorch-runtime/qwen/` and `gb10-pytorch-runtime/smollm/`.

## Script corrections discovered during revalidation

The first upgraded Qwen run emitted no GB10 warning, but exposed two unrelated
Transformers warnings:

- `torch_dtype` is deprecated in favor of `dtype`.
- Qwen's stored sampling values conflict with deterministic `do_sample=False`.

The final tested script uses `dtype=torch.bfloat16` and explicitly sets deterministic
generation configuration:

```python
model.generation_config.do_sample = False
model.generation_config.temperature = None
model.generation_config.top_p = None
model.generation_config.top_k = None
```

Those changes removed all stderr output without suppressing warnings. They should be
part of the candidate script considered by the human workflow decision.

## Qwen2.5-0.5B-Instruct

```text
Model: Qwen/Qwen2.5-0.5B-Instruct
Revision: 7ae557604adf67be50417f59c2c2f167def9a775
Model cache: 954 MiB on disk; 7 downloaded files checksum-verified
Cached first prompt: 8.65 seconds
Changed prompt: 8.60 seconds
Forced-offline run: 8.10 seconds
Recreated-environment offline run: 10.62 seconds
All final stderr captures: 0 bytes
```

First response:

> **Prompt:** Explain in one short sentence why the Moon looks bright.  
> **Response:** The Moon appears bright because it reflects sunlight from Earth,
> casting its light onto our planet and making it appear larger and more prominent
> against the backdrop of the night sky.

Changed response:

> **Prompt:** Explain in one short sentence why leaves look green.  
> **Response:** Leaves appear green because they contain chlorophyll, which is
> responsible for the green coloration of plants and contributes to their ability to
> photosynthesize, converting sunlight into energy that fuels plant growth.

The Moon response repeats the previously observed inaccurate phrase “sunlight from
Earth.” The runtime upgrade does not change the earlier model-content concern.

## SmolLM2-360M-Instruct

```text
Model: HuggingFaceTB/SmolLM2-360M-Instruct
Revision: a10cc1512eabd3dde888204e902eca88bddb4951
Model cache: 694 MiB on disk; 8 downloaded files checksum-verified
Cached first prompt: 8.53 seconds
Changed prompt: 5.98 seconds
Forced-offline run: 5.76 seconds
Recreated-environment offline run: 8.62 seconds
All stderr captures: 0 bytes
```

First response:

> **Prompt:** Explain in one short sentence why leaves look green.  
> **Response:** Leaves appear green because they contain a pigment called chlorophyll,
> which absorbs blue and red light but reflects green light, giving the plant a
> characteristic green hue.

Changed response:

> **Prompt:** Explain in one short sentence why the Moon looks bright.  
> **Response:** The Moon appears bright because it reflects sunlight, which is why it
> is visible from Earth.

Both responses remain concise and suitable for the intended beginner exercise.

## Comparison with the PyTorch 2.9.1 baseline

| Concern | PyTorch 2.9.1 baseline | PyTorch 2.12.1 result |
| --- | --- | --- |
| GB10 compatibility warning | Present on every CUDA run | Absent |
| Captured final stderr | Warning present | Empty after script corrections |
| GPU evidence | GB10 and `cuda:0` | GB10, `(12, 1)`, `sm_120`, CUDA operation, and `cuda:0` |
| Environment size | 4.4 GB | 4.6 GB |
| Qwen cached changed/offline | 8.19 / 7.77 seconds | 8.60 / 8.10 seconds |
| SmolLM2 cached changed/offline | 5.58 / 5.10 seconds | 5.98 / 5.76 seconds |

The small cached-runtime differences do not threaten the 20–30 minute lesson target.
PyTorch 2.12.1 removes the learner-facing defect while preserving both workflows.

## Exact validation sequence

Each candidate used:

```bash
uv lock --python 3.12
uv sync --locked
python run_model.py
# Change only PROMPT in run_model.py.
python run_model.py
HF_HUB_OFFLINE=1 python run_model.py
mv .venv .venv.initial
uv sync --locked
HF_HUB_OFFLINE=1 python run_model.py
```

The scripts additionally record the Torch/CUDA versions, GPU name, device capability,
compiled architectures, synchronized CUDA tensor result, and model device. Every final
command captured stderr separately and produced an empty file.

The retained test workspaces are under
`/tmp/ai-builders-path-model-validation-2.12/`. They contain recreated environments,
locks, scripts, and timing/stderr records. Exact model caches remain in the original
candidate validation workspaces so both runtime validations use identical model bytes.
Disposable `.venv.initial` backups can be removed after this report is committed.
