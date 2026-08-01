# PyTorch compatibility for the DGX Spark GB10

**Research date:** 2026-08-01  
**Ticket:** [Resolve PyTorch compatibility for the DGX Spark GB10](https://github.com/mattquayle/ai-builders-path/issues/25)

## Decision-ready recommendation

Revalidate one exact runtime on the DGX Spark:

```text
Python 3.12
torch==2.12.1+cu130
transformers==4.57.6
PyTorch index: https://download.pytorch.org/whl/cu130
```

If that focused run passes, use this runtime for the lesson. The official PyTorch
CUDA 13.0 index publishes a CPython 3.12, `manylinux_2_28`, AArch64 wheel for
`torch==2.12.1+cu130`; PyTorch classifies CUDA 13.0 as a stable 2.12 build, and
2.12.1 is its bug-fix release. [PyTorch CUDA 13.0 wheel
index](https://download.pytorch.org/whl/cu130/torch/) · [PyTorch release
matrix](https://github.com/pytorch/pytorch/blob/main/RELEASE.md#release-compatibility-matrix) ·
[PyTorch 2.12.1 release](https://github.com/pytorch/pytorch/releases/tag/v2.12.1)

The key change is not an `sm_121` cubin. PyTorch 2.12.1 formally describes code
built for compute capability 12.0 as compatible with hardware capabilities from
12.0 up to, but not including, 13.0; it separately identifies the DGX Spark GB10
as capability 12.1. Its CUDA 13.0 build matrix includes 12.0 code, so the GB10
satisfies PyTorch's compatibility predicate and `_check_capability()` should not
emit the warning seen with 2.9.1. This is support through PyTorch's declared
same-major compatibility rule, not evidence that the wheel contains a native
12.1 cubin. [PyTorch 2.12.1 CUDA compatibility
source](https://github.com/pytorch/pytorch/blob/v2.12.1/torch/cuda/__init__.py#L223-L354) ·
[upstream GB10 compatibility change](https://github.com/pytorch/pytorch/commit/6a47ee83268be26205b8d9f4f94e9e726eb03a7a)

Do not retain `torch==2.9.1+cu130` and teach learners to ignore or suppress its
warning. The successful validation proves that the two tested inference paths ran,
but it is not a general safety guarantee. A stable wheel with an explicit
compatibility rule is now available, so removing the false alarm at the dependency
level is the smaller and more honest learner experience. [Existing DGX Spark
validation](https://github.com/mattquayle/ai-builders-path/blob/validation/first-local-model-stack/docs/acceptance/first-local-model-stack.md) ·
[PyTorch 2.9.1 capability check](https://github.com/pytorch/pytorch/blob/v2.9.1/torch/cuda/__init__.py#L1308-L1385)

## Stable-wheel comparison

| Build | GB10 warning behavior established by source | Decision |
| --- | --- | --- |
| `2.9.1+cu130` | Its first capability check compares 12.1 with a maximum built capability of 12.0 and warns, even though a later check recognizes same-major binary compatibility. [PyTorch 2.9.1 source](https://github.com/pytorch/pytorch/blob/v2.9.1/torch/cuda/__init__.py#L1308-L1422) | Reject for the beginner lesson. |
| `2.10.0+cu130` | It retains the same minimum/maximum check, with CUDA 13.0 capped at 12.0. [PyTorch 2.10.0 source](https://github.com/pytorch/pytorch/blob/v2.10.0/torch/cuda/__init__.py#L1305-L1410) | Reject; it does not resolve the learner-facing warning. |
| `2.11.0+cu130` | It introduces an explicit compatibility table in which 12.0 code covers same-major devices, including 12.1. [PyTorch 2.11.0 source](https://github.com/pytorch/pytorch/blob/v2.11.0/torch/cuda/__init__.py#L223-L354) | Viable, but superseded by the 2.12 bug-fix line. |
| `2.12.1+cu130` | It retains the explicit 12.0-to-12.x compatibility rule and has a CPython 3.12 AArch64 wheel. [PyTorch 2.12.1 source](https://github.com/pytorch/pytorch/blob/v2.12.1/torch/cuda/__init__.py#L223-L354) · [wheel index](https://download.pytorch.org/whl/cu130/torch/) | **Preferred focused revalidation pin.** |
| `2.13.0+cu130` | The current latest release retains the compatibility rule and also has a CPython 3.12 AArch64 wheel. [PyTorch 2.13.0 source](https://github.com/pytorch/pytorch/blob/v2.13.0/torch/cuda/__init__.py#L223-L374) · [wheel index](https://download.pytorch.org/whl/cu130/torch/) · [release](https://github.com/pytorch/pytorch/releases/tag/v2.13.0) | Do not add a second hardware candidate: it offers no lesson-relevant capability over 2.12.1 and expands the unvalidated change. |

The version choice does not require a container or system CUDA change. NVIDIA's
current DGX Spark ComfyUI playbook creates a host virtual environment and installs
PyTorch from the same CUDA 13.0 wheel index, describing that path as compatible with
Blackwell GPUs. NVIDIA's current Spark release notes list driver 580.159.03 and CUDA
Toolkit 13.0.2. The lesson should leave both untouched and install only into its
project environment. [NVIDIA DGX Spark ComfyUI
playbook](https://build.nvidia.com/spark/comfy-ui/instructions) · [NVIDIA DGX Spark
release notes](https://docs.nvidia.com/dgx/dgx-spark/release-notes.html)

## Constraints preserved

- **Python 3.12:** the selected PyTorch wheel is tagged `cp312` for AArch64, and
  PyTorch's 2.12 release matrix covers Python 3.10–3.14. [PyTorch CUDA 13.0 wheel
  index](https://download.pytorch.org/whl/cu130/torch/) · [PyTorch release
  matrix](https://github.com/pytorch/pytorch/blob/main/RELEASE.md#release-compatibility-matrix)
- **Transformers 4.57.6:** the package's declared PyTorch requirement is
  `torch>=2.2` with no upper bound, and its Python requirement is 3.9 or newer;
  therefore the selected pins satisfy its published metadata. This is dependency
  compatibility, not a substitute for the full model revalidation. [Transformers
  4.57.6 package metadata](https://pypi.org/pypi/transformers/4.57.6/json)
- **Exact `uv` locking:** keep the PyTorch CUDA 13.0 index explicit, pin
  `torch==2.12.1+cu130` and `transformers==4.57.6` in the project, regenerate
  `uv.lock` with Python 3.12, and require `uv sync --locked`. The lock, rather than
  an unpinned install command, remains the learner's reproducible source of all
  transitive package versions and hashes. [uv lockfile
  documentation](https://docs.astral.sh/uv/concepts/projects/layout/#the-lockfile) ·
  [uv package-index documentation](https://docs.astral.sh/uv/concepts/indexes/)
- **Fast user-space install:** this remains the previously validated wheel-based,
  project-environment shape. No source compilation, nightly package, driver update,
  or CUDA Toolkit update is recommended. NVIDIA independently uses a virtual
  environment plus the official CUDA 13.0 PyTorch index on DGX Spark. [NVIDIA DGX
  Spark ComfyUI playbook](https://build.nvidia.com/spark/comfy-ui/instructions)

## Required focused hardware revalidation

Research can establish that the wheel exists and that PyTorch's own predicate treats
12.0 code as compatible with the GB10's 12.1 hardware. It cannot prove the complete
wheel-and-Transformers path on this Spark. Before choosing the lesson workflow, run
only `torch==2.12.1+cu130` against the already validated candidates and require all of
the following:

1. regenerate and install the exact Python 3.12 `uv.lock` with `uv sync --locked`;
2. record `torch.__version__ == "2.12.1+cu130"`, `torch.version.cuda`,
   `torch.cuda.get_device_name(0)`, `torch.cuda.get_device_capability(0) == (12, 1)`,
   and `torch.cuda.get_arch_list()`;
3. capture stderr from CUDA initialization and require no PyTorch compatibility
   warning;
4. execute a real CUDA tensor operation followed by `torch.cuda.synchronize()`;
5. repeat the full first-prompt, changed-prompt, cached-offline, and recreated-
   environment offline checks with Transformers 4.57.6; and
6. compare cold install size and time with the recorded 2.9.1 baseline so the
   lesson's pacing and storage statements remain evidence-based.

If the compatibility warning still appears, the learner-facing recovery should be
one short check: run `uv sync --locked`, confirm that the printed version is exactly
`2.12.1+cu130`, and stop for support if the warning persists. The main happy path
should contain no explanation of the old warning, and the lesson should never hide it
with a warnings filter.
