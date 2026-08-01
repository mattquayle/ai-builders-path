# First local model stack: DGX Spark validation

**Validation date:** 2026-08-01  
**Hardware:** NVIDIA DGX Spark, ARM64, NVIDIA GB10, driver 580.159.03  
**Host OS:** Ubuntu 24.04.4 LTS  
**Ticket:** [Validate candidate model workflows on a DGX Spark](https://github.com/mattquayle/ai-builders-path/issues/19)

## Result

Both research candidates completed the required workflow on the DGX Spark without
system-level changes:

- a Python 3.12 project-local virtual environment installed from an exact `uv.lock`;
- PyTorch reported CUDA available and named the NVIDIA GB10;
- the model parameter device printed `cuda:0`;
- two prompts produced coherent, visibly different responses;
- forced `HF_HUB_OFFLINE=1` runs succeeded from the exact cached revision;
- deleting and recreating only `.venv` from the lock preserved offline model reuse.

The shared runtime has one learner-facing defect: `torch==2.9.1+cu130` warns that the
GB10 has CUDA capability 12.1 while this wheel declares support through 12.0. Both
models nevertheless loaded and generated successfully on `cuda:0`. This warning needs
a focused compatibility decision before the lesson workflow is selected.

## Shared runtime

Both candidates used:

```text
Python 3.12.3
torch 2.9.1+cu130
transformers 4.57.6
```

The generated locks resolved 43 packages. A cold sync into an empty package cache took
approximately 60 seconds on this host and produced a 4.4 GB `.venv`. The console listed
roughly 2.7 GB of CUDA, PyTorch, Triton, and supporting package downloads. A recreation
from the retained uv package cache took 0.14 seconds for Qwen and 0.13 seconds for
SmolLM2.

The exact tested project definitions, locks, and scripts are preserved beside this
report under `first-local-model-stack/qwen/` and `first-local-model-stack/smollm/`.

## Qwen2.5-0.5B-Instruct

```text
Model: Qwen/Qwen2.5-0.5B-Instruct
Revision: 7ae557604adf67be50417f59c2c2f167def9a775
Hub cache: 954 MiB on disk; hf reported 999.6 MB for 7 cached files
First run: 23.76 s, max RSS 2,021,632 KiB
Changed-prompt run: 8.19 s, max RSS 1,925,836 KiB
Forced-offline run: 7.77 s, max RSS 1,924,180 KiB
Recreated-environment offline run: 10.52 s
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
> photosynthesize.

The Moon response is broadly useful but includes the inaccurate phrase “sunlight from
Earth.” The leaves response is coherent. Qwen passes the mechanical workflow but its
exact learner prompts need content review.

`hf cache verify` checksum-verified the seven downloaded files at the pinned revision.
Three optional remote repository files were not downloaded by `from_pretrained()`.

## SmolLM2-360M-Instruct

```text
Model: HuggingFaceTB/SmolLM2-360M-Instruct
Revision: a10cc1512eabd3dde888204e902eca88bddb4951
Hub cache: 694 MiB on disk; hf reported 727.1 MB for 8 cached files
First run: 18.89 s, max RSS 1,847,000 KiB
Changed-prompt run: 5.58 s, max RSS 1,808,916 KiB
Forced-offline run: 5.10 s, max RSS 1,807,044 KiB
Recreated-environment offline run: 8.24 s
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

Both responses are concise, coherent, and suitable for the intended beginner exercise.

`hf cache verify` checksum-verified the eight downloaded files at the pinned revision.
Nineteen optional remote repository files—such as alternate formats and repository
metadata—were not downloaded by `from_pretrained()`.

## Comparison for the next decision

SmolLM2 used about 260 MiB less on-disk model cache, started about five seconds faster
on the first measured run, and produced the stronger pair of responses for these exact
prompts. Qwen also passed, but its first answer contained a small factual defect. Both
share the 4.4 GB runtime environment and the same PyTorch capability warning, so model
choice alone cannot remove that warning.

These results do not make the final lesson choice. They provide hardware evidence for
[Choose the lesson-two model workflow](https://github.com/mattquayle/ai-builders-path/issues/20).

## Exact validation commands

Each candidate used the same command sequence from its workspace:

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

Model caches were isolated through candidate-specific `HF_HOME` directories during the
test. The retained validation workspaces are under
`/tmp/ai-builders-path-model-validation/`; they contain recreated `.venv` directories,
exact model caches, locks, and scripts. Disposable `.venv.initial` backups and the cold
sync measurement workspace can be removed after this report is committed.
