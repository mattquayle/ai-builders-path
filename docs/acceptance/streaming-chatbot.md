# Streaming Chatbot Acceptance Record

## Test Context

- Date: 2026-08-08
- Checked commit: `10f9d87742e1f96a3cf17560cd6588058c1517c4`
- Host: NVIDIA DGX Spark
- Project: `~/ai-builders-path/first-local-model`
- Python: `3.12`
- Environment: retained `uv` locked environment
- Model: `HuggingFaceTB/SmolLM2-360M-Instruct`
- Model revision: `a10cc1512eabd3dde888204e902eca88bddb4951`
- PyTorch: `2.12.1+cu130`
- Transformers: `4.57.6`
- Device: `cuda:0`

## Phase 1 Smoke Test

The Phase 1 implementation at the checked commit was manually verified on the DGX
Spark before Phase 2 began.

Commands exercised:

```bash
cd ~/ai-builders-path/first-local-model
cp persistent_chat.py streaming_chat.py
uv run python streaming_chat.py
```

Observed:

- Startup reported `Using GPU: NVIDIA GB10` and `Model device: cuda:0`.
- A sufficiently long deterministic reply became visible in multiple increments before generation finished.
- The learner-built file matched the lesson complete-file block and canonical reference.
- `persistent_chat.py` remained unchanged as the recovery baseline.

## Phase 2 Regression Test

Status: passed on the DGX Spark.

Commands used to inspect persisted state included:

```bash
cd ~/ai-builders-path/first-local-model
sha256sum conversation.json
uv run python streaming_chat.py
python3 -m json.tool conversation.json
sha256sum conversation.json
```

Observed:

- A completed streamed reply was restored from `conversation.json` exactly once after quitting and restarting.
- `/reset` cleared in-memory and saved history while retaining the system prompt; cleared exchanges did not return after restart.
- Exceeding `MAX_EXCHANGES` evicted the oldest complete user/assistant exchange and retained valid alternating pairs within the inherited bound.
- A forced generation failure after partial text display left the previous `conversation.json` checksum and contents unchanged.
- Successful turns persisted only complete alternating user/assistant exchanges.
