# Candidate stacks for a first local model on DGX Spark

**Research date:** 2026-08-01

**Scope:** decision support for a beginner lesson that must use an isolated user-space environment, leave the DGX OS driver and CUDA installation alone, require no model account or token, prove NVIDIA GPU use, and favor a fast dependable first result over model quality. This research narrows the field to two candidates for real-hardware validation; it does not make the final workflow choice.

## Decision-ready recommendation

Validate one deliberately small PyTorch/Transformers workflow with two model revisions:

1. **Preferred validation candidate:** `Qwen/Qwen2.5-0.5B-Instruct` at revision `7ae557604adf67be50417f59c2c2f167def9a775`.
2. **Minimum-download fallback:** `HuggingFaceTB/SmolLM2-360M-Instruct` at revision `a10cc1512eabd3dde888204e902eca88bddb4951`.

Both candidates use Python 3.12, an isolated `.venv`, `torch==2.9.1+cu130` from PyTorch's CUDA 13.0 index, and `transformers==4.57.6`. Keep dependency resolution reproducible with a committed `uv.lock`, not only top-level version pins: uv's project workflow maintains a cross-platform lockfile with exact resolved versions, and its PyTorch integration supports selecting an explicit PyTorch index. [uv: project lock and sync](https://docs.astral.sh/uv/concepts/projects/sync/) · [uv: PyTorch integration](https://docs.astral.sh/uv/guides/integration/pytorch/)

This runtime is a credible Spark candidate, not a hardware-validated result. DGX Spark is an ARM64 system with an integrated NVIDIA GPU, and the current DGX OS release reports CUDA Toolkit 13.0.2. PyTorch's official CUDA 13.0 package index publishes `torch==2.9.1+cu130` wheels for CPython 3.12 on `manylinux_2_28_aarch64`; NVIDIA also tells Spark users to install PyTorch from that CUDA 13.0 index in a host virtual environment. Transformers 4.57.6 supports Python 3.9 and later and requires PyTorch 2.2 or later, so the declared versions are compatible on paper. [NVIDIA: DGX Spark system overview](https://docs.nvidia.com/dgx/dgx-spark/system-overview.html) · [NVIDIA: DGX Spark release notes](https://docs.nvidia.com/dgx/dgx-spark/release-notes.html) · [PyTorch: CUDA 13.0 wheel index](https://download.pytorch.org/whl/cu130/torch/) · [NVIDIA: ComfyUI virtual-environment and PyTorch setup](https://build.nvidia.com/spark/comfy-ui/instructions) · [PyPI: Transformers 4.57.6 release metadata](https://pypi.org/pypi/transformers/4.57.6/json)

The two model choices intentionally share the runtime and script shape. Hardware validation can therefore compare download/startup time and learner-visible answers rather than confounding the model comparison with a second inference engine.

## Candidate comparison

| Concern | Qwen2.5-0.5B-Instruct | SmolLM2-360M-Instruct |
| --- | --- | --- |
| Exact revision | `7ae557604adf67be50417f59c2c2f167def9a775` | `a10cc1512eabd3dde888204e902eca88bddb4951` |
| Access | Public and ungated; no Hub token is required for these public files | Public and ungated; no Hub token is required for these public files |
| License | Apache-2.0, with a license file at the pinned revision | Apache-2.0 in the repository metadata/model card |
| Parameters | About 0.49 billion BF16 parameters | About 0.36 billion BF16 parameters |
| Required weight download | One 988,097,824-byte safetensors file, plus small tokenizer/config files | One 723,674,912-byte safetensors file, plus small tokenizer/config files |
| Script fit | Official chat-template example using `AutoTokenizer`, `AutoModelForCausalLM`, and `generate()` | The same official chat-template pattern using standard `LlamaForCausalLM` architecture |
| Main validation risk | Slightly larger download; responses from a very small model still need prompt testing | The smallest download, but 360M response quality may be too weak for a satisfying first success |

The access state, exact revisions, parameter counts, licenses, and byte sizes above come from the model owners' repository pages and Hugging Face's first-party model API. The API currently reports `private: false` and `gated: false` for each repository. [Qwen model API](https://huggingface.co/api/models/Qwen/Qwen2.5-0.5B-Instruct?blobs=true) · [Qwen pinned tree](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct/tree/7ae557604adf67be50417f59c2c2f167def9a775) · [Qwen license](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct/blob/7ae557604adf67be50417f59c2c2f167def9a775/LICENSE) · [SmolLM2 model API](https://huggingface.co/api/models/HuggingFaceTB/SmolLM2-360M-Instruct?blobs=true) · [SmolLM2 pinned tree](https://huggingface.co/HuggingFaceTB/SmolLM2-360M-Instruct/tree/a10cc1512eabd3dde888204e902eca88bddb4951) · [SmolLM2 model card](https://huggingface.co/HuggingFaceTB/SmolLM2-360M-Instruct)

Qwen is the preferred candidate because it remains under a 1 GB weight download while offering more parameters than SmolLM2, without Qwen3's default thinking mode or its extra prompt-template switch. This preference is an inference from the published file sizes and interfaces, not a claim that its learner-visible output is better; only the Spark validation should decide that. Qwen and Hugging Face both publish minimal Transformers chat examples for these exact model families. [Qwen pinned model page](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct/tree/7ae557604adf67be50417f59c2c2f167def9a775) · [SmolLM2 model page](https://huggingface.co/HuggingFaceTB/SmolLM2-360M-Instruct)

## Minimal beginner script shape

Use the direct model API rather than `pipeline(..., device_map="auto")`. The script should make the required GPU claim explicit and fail closed instead of silently running on the CPU:

```python
import torch
from transformers import AutoModelForCausalLM, AutoTokenizer

MODEL_ID = "<candidate model id>"
MODEL_REVISION = "<candidate commit>"

if not torch.cuda.is_available():
    raise RuntimeError("CUDA is not available. Stop and return to the readiness check.")

device = torch.device("cuda")
print(f"NVIDIA GPU: {torch.cuda.get_device_name(0)}")

tokenizer = AutoTokenizer.from_pretrained(MODEL_ID, revision=MODEL_REVISION)
model = AutoModelForCausalLM.from_pretrained(
    MODEL_ID,
    revision=MODEL_REVISION,
    torch_dtype=torch.bfloat16,
).to(device)
print(f"Model device: {next(model.parameters()).device}")

prompt = "<clearly marked learner-editable prompt>"
messages = [{"role": "user", "content": prompt}]
inputs = tokenizer.apply_chat_template(
    messages,
    add_generation_prompt=True,
    tokenize=True,
    return_dict=True,
    return_tensors="pt",
).to(device)
outputs = model.generate(**inputs, max_new_tokens=80, do_sample=False)
reply = tokenizer.decode(
    outputs[0][inputs["input_ids"].shape[-1] :],
    skip_special_tokens=True,
)
print(f"Prompt: {prompt}\nResponse: {reply}")
```

PyTorch defines `torch.cuda.is_available()` as the check for whether CUDA is currently available and `torch.cuda.get_device_name()` as the device-name query. Printing the model parameter's device adds evidence that the model itself was moved to CUDA, not merely that a GPU exists. [PyTorch: `torch.cuda.is_available`](https://docs.pytorch.org/docs/stable/generated/torch.cuda.is_available.html) · [PyTorch: `torch.cuda.get_device_name`](https://docs.pytorch.org/docs/stable/generated/torch.cuda.get_device_name.html) · [PyTorch: `Module.to`](https://docs.pytorch.org/docs/stable/generated/torch.nn.Module.html#torch.nn.Module.to)

Both model owners document the same chat-template and `generate()` flow, so the script does not depend on undocumented prompt formatting. Transformers accepts a Git commit as `revision` when loading a pretrained model. [Qwen model usage](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct) · [SmolLM2 model usage](https://huggingface.co/HuggingFaceTB/SmolLM2-360M-Instruct) · [Transformers: `from_pretrained`](https://huggingface.co/docs/transformers/main_classes/model#transformers.PreTrainedModel.from_pretrained)

`do_sample=False` keeps the initial path deterministic and makes failures easier to reproduce. Hardware validation must still confirm that each of the lesson's two prompts yields a coherent and observably different response; this cannot be established from a model card.

## Download, cache, and offline behavior

`from_pretrained()` downloads and caches the selected revision. Hugging Face documents `~/.cache/huggingface/hub` as the default Hub cache (unless `HF_HOME`, `HF_HUB_CACHE`, or `XDG_CACHE_HOME` changes it), and Transformers can reuse files already present there. A second validation run should set `HF_HUB_OFFLINE=1`; the Hub documentation says this disables HTTP calls and uses cached files, while raising an error if the required files are absent. [Transformers: cache setup and offline mode](https://huggingface.co/docs/transformers/en/installation#offline-mode) · [Hugging Face Hub: environment variables](https://huggingface.co/docs/huggingface_hub/en/package_reference/environment_variables)

State the candidate's weight size separately from total first-run network and disk use. Tokenizer/config files, Python wheels, and cached download staging add overhead, and the exact end-to-end total must be measured on the Spark rather than inferred from the weight alone.

## Real-hardware validation matrix

Run these checks for both candidates from the post-readiness starting point:

1. Confirm Python 3.12 and create a fresh project-local `.venv`; install from the locked dependency graph without `sudo` or changes to the host CUDA/driver.
2. Record dependency download size, elapsed install time, final environment size, and the exact versions reported by Python.
3. Record the first model download's transferred bytes, elapsed time, cache path, and free disk before and after.
4. Confirm `torch.cuda.is_available()` is true, the printed GPU name is the Spark's NVIDIA GPU, and the printed model device begins with `cuda`.
5. Run the exact first lesson prompt, edit only the marked prompt, run again, and judge whether both responses are coherent and visibly different within the 80-token cap.
6. Disconnect from the network or set `HF_HUB_OFFLINE=1`, then confirm a second run succeeds from the exact cached revision.
7. Delete and recreate only `.venv`, sync from the lock, and confirm the cached model remains reusable.

Select Qwen if both pass within the lesson's timing and reliability limits. Select SmolLM2 only if its smaller transfer materially improves the experience and its exact lesson prompts remain satisfying. If neither passes, reopen stack research rather than weakening the GPU, account-free, or system-change constraints.

## Bounded failure and recovery cases

- **Dependency resolution or wrong wheel:** stop if the lock cannot install the `aarch64` CUDA 13.0 PyTorch build. Do not accept a CPU-only PyTorch fallback. Recheck Python architecture/version and the configured PyTorch index.
- **Network/download error:** retry the locked install or exact-revision model load after checking connectivity. Hugging Face documents separate errors for missing repositories/revisions, metadata failures, and unavailable cached files. [Hugging Face Hub: file download API](https://huggingface.co/docs/huggingface_hub/en/package_reference/file_download)
- **Insufficient storage:** report the measured space requirement from hardware validation; free space without deleting the reusable project or unrelated cache entries, then rerun.
- **CUDA unavailable:** stop and return to the existing readiness lesson. Do not install a driver or CUDA toolkit in this lesson.
- **Model/input device mismatch:** the script owns this error by moving both model and tokenized inputs to the same `cuda` device; if it persists, restore the provided script rather than adding learner-facing device tuning.
- **Model startup or generation failure:** retry with the exact lock, model revision, script, and bounded token count. Escalate unlisted failures to maintainers rather than expanding the lesson into general framework troubleshooting.
- **Offline run before a complete download:** reconnect once to populate the exact revision; offline mode cannot reconstruct files that are absent from the cache. [Transformers: offline mode](https://huggingface.co/docs/transformers/en/installation#offline-mode)

## Candidates not advanced

### Qwen3-0.6B

Qwen3-0.6B is public, Apache-2.0, and small enough to run, but its BF16 weights are about 1.5 GB and thinking mode is enabled by default. The model owner requires an `enable_thinking=False` chat-template option to suppress reasoning markup and recommends mode-specific sampling settings. That extra behavior and roughly 50% larger weight file do not serve a first lesson whose priority is dependable speed rather than model quality. [Qwen3-0.6B pinned tree](https://huggingface.co/Qwen/Qwen3-0.6B/tree/c1899de289a04d12100db370d81485cdf75e47ca) · [Qwen3 model card: thinking modes](https://huggingface.co/Qwen/Qwen3-0.6B#switching-between-thinking-and-non-thinking-mode)

### llama-cpp-python

`llama-cpp-python` supports CUDA, but its official instructions say the ordinary package install builds llama.cpp from source and requires a C compiler. Its documented prebuilt CUDA wheels cover CUDA 12.1 through 12.5, not the Spark's CUDA 13.0 stack; the project's CUDA 13.0 release assets are Linux `x86_64`, not `aarch64`. A Spark path would therefore add a native CMake/CUDA build and architecture-specific failure modes before the learner can run the Python script. [llama-cpp-python: installation and CUDA backend](https://github.com/abetlen/llama-cpp-python#installation) · [llama-cpp-python: CUDA 13.0 release assets](https://github.com/abetlen/llama-cpp-python/releases/tag/v0.3.34-cu130)

NVIDIA's own llama.cpp Spark playbook confirms that the native route requires system packages, a source clone, and a CUDA build tailored to `sm_121`. It is a credible later lesson, but it violates this lesson's no-system-change boundary and its beginner pacing target. [NVIDIA: llama.cpp on DGX Spark](https://build.nvidia.com/spark/llama-cpp/instructions)

### Serving runtimes and containers

vLLM, SGLang, TensorRT-LLM, NIM, and llama-server are designed around serving or API workflows. Model serving and APIs are explicitly outside this destination, while the direct Transformers script already exposes the four concepts this lesson intends to teach. NVIDIA's Spark playbooks also commonly introduce Docker, service startup, ports, or authentication around those stacks, increasing the operational surface without improving the required prompt-to-response proof. [NVIDIA: DGX Spark playbooks](https://github.com/NVIDIA/dgx-spark-playbooks) · [NVIDIA: NGC account and container workflow](https://docs.nvidia.com/dgx/dgx-spark/ngc.html)

## Decision boundary

This research resolves which candidates deserve scarce Spark validation time. It does **not** select the final model, assert measured timings, approve learner-facing wording, or prove that either stack passes on the hardware. Those decisions remain with real-hardware validation and the subsequent human walkthrough.
