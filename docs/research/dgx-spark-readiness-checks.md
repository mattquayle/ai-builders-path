# Authoritative DGX Spark readiness checks

**Research date:** 2026-08-01

**Scope:** a short, beginner-facing base-system readiness check before any model-serving stack is chosen. All factual statements below are supported by NVIDIA-owned documentation.

## Decision-ready recommendation

Use five read-only commands: `whoami`, `head -n 2 /etc/os-release`, `uname -m`, `nvidia-smi -L`, and `nvidia-smi`. They prove that the learner can execute terminal commands, sees the installed base OS, is on the expected ARM64 platform, can see a GPU through the NVIDIA driver, and can query its current driver/GPU state. NVIDIA’s own DGX Spark OpenShell playbook uses `/etc/os-release` and `nvidia-smi` for this sort of OS/GPU confirmation. These checks do **not** prove that a model server, framework, container workflow, network connection, or a particular amount of free memory is ready; those belong to later lessons. DGX Spark supports both local and SSH-based access, so this sequence works at the Spark’s desktop terminal or in an SSH session. [NVIDIA: OpenShell instructions](https://build.nvidia.com/spark/openshell/instructions) · [NVIDIA: System Overview](https://docs.nvidia.com/dgx/dgx-spark/system-overview.html) · [NVIDIA: Initial Setup](https://docs.nvidia.com/dgx/dgx-spark/first-boot.html)

NVIDIA documents its longer Field Diagnostic separately as a hardware health/RMA pre-check. It requires disabling Secure Boot, switching to a TTY, root access, and takes about 30 minutes, so it is explicitly unsuitable as the first lesson’s lightweight diagnostic. [NVIDIA: Support / Field Diagnostic Software](https://docs.nvidia.com/dgx/dgx-spark/support.html)

## Suggested command sequence

### 1. Confirm that the terminal session is usable

```bash
whoami
```

**Success signal:** the command prints a non-empty account name and returns to the prompt. This is intentionally a minimal interaction check, not an identity or permissions test. NVIDIA’s first-boot process creates a user account for system access; a finished first-boot setup is the prerequisite for this lesson. [NVIDIA: Initial Setup](https://docs.nvidia.com/dgx/dgx-spark/first-boot.html)

**Bounded recovery:** if the command cannot be entered or no prompt is available, reconnect to the Spark locally or over SSH. Both access modes are supported; if first-time network setup cannot be resumed, NVIDIA directs the learner to connect a display, keyboard, and mouse. [NVIDIA: System Overview](https://docs.nvidia.com/dgx/dgx-spark/system-overview.html) · [NVIDIA: Initial Setup](https://docs.nvidia.com/dgx/dgx-spark/first-boot.html)

### 2. Check the expected CPU architecture

```bash
uname -m
```

**Success signal:** `aarch64` is the expected Linux architecture value for DGX Spark’s ARM64-based processor. The wording and case of the value are owned by the operating system, so the lesson should accept architecture-equivalent ARM64 output if the installed OS presents it differently. NVIDIA specifies a 20-core ARM64-based processor with an integrated GPU. [NVIDIA: System Overview](https://docs.nvidia.com/dgx/dgx-spark/system-overview.html)

**Bounded recovery:** if the result is clearly x86-64 (such as `x86_64`), stop the lesson: the terminal is probably on a different computer rather than the Spark. Reconnect to the Spark, then repeat the check; do not install anything to change this result. DGX Spark can be accessed from another computer over SSH, which makes this mix-up plausible. [NVIDIA: System Overview](https://docs.nvidia.com/dgx/dgx-spark/system-overview.html)

### 3. Show the installed base OS

```bash
head -n 2 /etc/os-release
```

**Success signal:** the command prints the operating-system identification lines. NVIDIA’s DGX Spark OpenShell instructions use this command before `nvidia-smi` to check the OS and GPU. Treat it as a record-the-result step rather than a hard-coded version check: NVIDIA software versions vary by release and system type. [NVIDIA: OpenShell instructions](https://build.nvidia.com/spark/openshell/instructions) · [NVIDIA: Release Notes](https://docs.nvidia.com/dgx/dgx-spark/release-notes.html)

**Bounded recovery:** if this does not identify the expected installed Linux system, do not attempt to change the OS during the lesson. Confirm the connection target and complete NVIDIA’s setup/recovery process before continuing. [NVIDIA: Initial Setup](https://docs.nvidia.com/dgx/dgx-spark/first-boot.html)

### 4. Identify the GPU exposed to the driver

```bash
nvidia-smi -L
```

**Success signal:** at least one GPU line is printed (normally numbered starting at `GPU 0`), with an NVIDIA GPU name and UUID. Treat the driver-reported name as the source of truth; do not require an exact model-name string in learner-facing checks because NVIDIA’s user guide describes DGX Spark’s GPU as integrated rather than prescribing a particular `nvidia-smi -L` spelling. DGX Spark is a Grace Blackwell system with an integrated GPU. [NVIDIA: System Overview](https://docs.nvidia.com/dgx/dgx-spark/system-overview.html)

**Bounded recovery:** if the shell reports that `nvidia-smi` is not found, or it reports that it could not communicate with the NVIDIA driver, stop and complete/recover the supported DGX Spark setup rather than installing a generic driver. NVIDIA’s initial setup downloads and installs the full software image and may reboot more than once; NVIDIA also provides System Recovery for installing the latest Spark software when setup cannot complete. [NVIDIA: Initial Setup](https://docs.nvidia.com/dgx/dgx-spark/first-boot.html)

### 5. Run the lightweight driver-and-GPU diagnostic

```bash
nvidia-smi
```

**Success signal:** the command returns a status table rather than an error, including an NVIDIA-SMI/driver header and a GPU entry. This is the recommended lightweight diagnostic because it queries the installed NVIDIA driver and GPU without downloading a container, model, or additional package. NVIDIA’s own DGX Spark documentation uses `nvidia-smi` as the GPU-access validation command inside a GPU-enabled container, and separately documents the expected output differences on Spark’s integrated GPU. [NVIDIA: NGC / GPU Access Problems](https://docs.nvidia.com/dgx/dgx-spark/ngc.html) · [NVIDIA: Known Issues](https://docs.nvidia.com/dgx/dgx-spark/known-issues.html)

**Expected variation — do not mark as a failure:** `Memory-Usage` can show `Not Supported`. NVIDIA says this is expected on iGPU platforms because they do not have dedicated framebuffer memory; DGX Spark uses unified memory shared by the GPU, CPU, and other compute engines. The lesson must not turn this field into a pass/fail memory-capacity test. [NVIDIA: Known Issues](https://docs.nvidia.com/dgx/dgx-spark/known-issues.html)

**Expected variation — do not compare exact versions:** driver and CUDA version numbers can vary with the DGX Spark software release. NVIDIA says the CUDA version delivered with a software update has been verified with the system hardware at that release; therefore, the readiness check should only require that the command succeeds, not a fixed version string. [NVIDIA: Known Issues](https://docs.nvidia.com/dgx/dgx-spark/known-issues.html)

**Bounded recovery:** for command-not-found or driver-communication failures, do not give beginner learners driver-install commands. Ask them to use DGX Dashboard to check for updates, then restart only when prompted by the update process; NVIDIA strongly recommends Dashboard updates. If the problem remains after the supported setup/update path, use NVIDIA DGX Spark hardware support or the NVIDIA DGX Spark forums. [NVIDIA: OS and Component Update Guide](https://docs.nvidia.com/dgx/dgx-spark/os-and-component-update.html) · [NVIDIA: Support](https://docs.nvidia.com/dgx/dgx-spark/support.html)

## Deliberate exclusions

- Do not use `nvidia-smi` memory values to judge whether enough GPU memory is free. DGX Spark has unified memory, and NVIDIA specifically documents both `Memory-Usage: Not Supported` and limitations in interpreting reported allocatable memory. [NVIDIA: Known Issues](https://docs.nvidia.com/dgx/dgx-spark/known-issues.html)
- Do not make Docker, NGC login, CUDA compilation, a model download, or inference a prerequisite. NVIDIA lists CUDA, container support, and NGC among the preconfigured software, but those validate a later chosen workflow rather than the base system. [NVIDIA: System Overview](https://docs.nvidia.com/dgx/dgx-spark/system-overview.html)
- Do not run NVIDIA Field Diagnostic in this lesson. It is a separate, disruptive, roughly 30-minute health/RMA procedure. [NVIDIA: Support / Field Diagnostic Software](https://docs.nvidia.com/dgx/dgx-spark/support.html)

## Proposed lesson-level pass condition

The learner has a usable terminal session on the Spark, sees an ARM64 architecture, and receives a GPU status table from `nvidia-smi`; `Memory-Usage: Not Supported` remains a valid pass. This is enough to enter later stack-specific lessons with justified confidence in basic access and the installed NVIDIA driver/GPU path, while retaining an honest boundary around what has not yet been tested. [NVIDIA: System Overview](https://docs.nvidia.com/dgx/dgx-spark/system-overview.html) · [NVIDIA: Known Issues](https://docs.nvidia.com/dgx/dgx-spark/known-issues.html)
