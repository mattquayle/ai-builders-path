# Validation of the pinned model for bounded multi-turn chat

**Research date:** 2026-08-01

**Question:** Can the existing pinned `HuggingFaceTB/SmolLM2-360M-Instruct` model and lesson runtime support a deterministic terminal chatbot with an editable system prompt, bounded in-process history, and a concrete multi-turn recall demonstration?

## Decision-ready conclusion

Yes—for this narrow teaching outcome, keep the existing model, revision, and runtime. No technical finding forces a replacement model or runtime.

The pinned model has a native chat template for `system`, `user`, and `assistant` messages, and the existing `transformers==4.57.6` code path already uses the correct `apply_chat_template(..., add_generation_prompt=True, tokenize=True)` flow. Its model and tokenizer metadata both set an 8,192-token maximum. A local deterministic test on the DGX Spark's NVIDIA GB10 showed that replaying a short history lets the model recall simple facts from an earlier turn. The same question without history did not recover those facts.

The model is only 360M parameters and is not reliable on every prompt. Use a validated, simple recall exchange for the learner-facing success check, and describe the behavior as **using replayed context**, not as durable memory or guaranteed recall. The model owner's limitations say its output may be factually inaccurate or logically inconsistent and should be critically evaluated. [Pinned model card](https://huggingface.co/HuggingFaceTB/SmolLM2-360M-Instruct/blob/a10cc1512eabd3dde888204e902eca88bddb4951/README.md)

## Relevant model and runtime contract

The pinned tokenizer's template iterates over the supplied messages, renders each message's role and content between `<|im_start|>` and `<|im_end|>`, and adds an `assistant` header when `add_generation_prompt=True`. If no explicit system message is supplied, it injects the model's default system message; if an explicit system message comes first, it uses that message instead. This directly supports an editable `SYSTEM_PROMPT` and complete `user`/`assistant` history. [Pinned tokenizer configuration](https://huggingface.co/HuggingFaceTB/SmolLM2-360M-Instruct/blob/a10cc1512eabd3dde888204e902eca88bddb4951/tokenizer_config.json)

Hugging Face's Transformers documentation defines chats as ordered dictionaries with `role` and `content`, identifies `system`, `user`, and `assistant` as the common roles, and explains that `add_generation_prompt=True` marks the point where the assistant response begins. It also recommends tokenizing through `apply_chat_template` to avoid duplicating special tokens. [Transformers chat-template documentation](https://huggingface.co/docs/transformers/chat_templating)

Both `max_position_embeddings` in the pinned model configuration and `model_max_length` in the pinned tokenizer configuration are `8192`. This is a maximum token sequence length, not a number of messages or turns. Prompt tokens and newly generated tokens must fit within it together. [Pinned model configuration](https://huggingface.co/HuggingFaceTB/SmolLM2-360M-Instruct/blob/a10cc1512eabd3dde888204e902eca88bddb4951/config.json) · [Pinned tokenizer configuration](https://huggingface.co/HuggingFaceTB/SmolLM2-360M-Instruct/blob/a10cc1512eabd3dde888204e902eca88bddb4951/tokenizer_config.json)

The existing starter already pins revision `a10cc1512eabd3dde888204e902eca88bddb4951`, loads the model in `bfloat16`, moves it to `cuda:0`, uses the tokenizer's chat template, decodes only newly generated tokens, and disables sampling. The chatbot can extend this exact flow without a dependency change. [Existing `run_model.py`](../../starter-projects/first-local-model/run_model.py) · [Existing `pyproject.toml`](../../starter-projects/first-local-model/pyproject.toml)

## Local validation

The checks ran from the existing locked workspace with:

- model: `HuggingFaceTB/SmolLM2-360M-Instruct` at revision `a10cc1512eabd3dde888204e902eca88bddb4951`;
- `transformers==4.57.6`;
- `torch==2.12.1+cu130`;
- `dtype=torch.bfloat16` on `cuda:0` (`NVIDIA GB10`);
- `do_sample=False`, with temperature, top-p, and top-k unset;
- the model and packages loaded from local caches.

Each recall check generated an assistant response, appended that response to the message history, appended a follow-up user question, and regenerated from the full bounded history. A control sent the follow-up question with only the system message. The deterministic runs produced these representative results:

| Earlier user statement | Follow-up | With replayed history | Without history | Result |
| --- | --- | --- | --- | --- |
| `My name is Maya.` | `What is my name?` | `Your name is Maya.` | Said it lacked the personal information | Suitable demonstration |
| `The locker code is 7391.` | `What is the locker code?` | `The locker code is 7391.` | Gave a generic description of locker codes | Recall worked, but avoid credential-like framing |
| `I have a blue bicycle.` | `What color is my bicycle?` | Identified blue | Said it lacked the information | Recall worked |
| `My favorite planet is Saturn.` | `What is my favorite planet?` | Incorrectly changed the answer to Jupiter | Said it lacked the preference | Not reliable enough for the lesson check |

The recommended learner success exchange is therefore:

1. User: `My name is Maya.`
2. Assistant: acknowledges Maya (exact wording may vary if the prompt changes later).
3. User: `What is my name?`
4. Expected semantic signal: the response identifies `Maya`.
5. Run `/reset`, ask `What is my name?` again, and observe that the model no longer has the earlier statement in its input context.

The first-turn and recall-turn prompts in this exchange used 36 and 79 input tokens respectively, comfortably below the 8,192-token limit.

### Editable system behavior

An explicit system message is technically supported and produced visible deterministic changes:

- `Answer the user in English.` plus `How do you say hello to a friend?` produced `Hello, my friend!`.
- `Answer the user in French.` produced `Bonjour, merci, bonne chance.`
- `You are a pirate. Answer like a pirate.` produced pirate-styled text.

However, a stricter instruction to begin every reply with an exact prefix was ignored. The practice should invite learners to change the system prompt and observe its influence, while avoiding a claim that the 360M model will obey every system instruction exactly. Language or broad style is a more dependable demonstration than exact output formatting.

## Constraints for the lesson specification

1. Keep the explicit system message at index zero. Store only complete user/assistant exchanges after it.
2. On each turn, append the user's message, apply the model's chat template to the bounded message list, generate non-streamingly, decode only the new tokens, then append that assistant reply.
3. Define `/reset` as clearing all user/assistant messages while restoring the same system message. This makes the loss of recalled context directly observable.
4. Bound history by complete exchanges, not individual messages, so a retained user message never loses its corresponding assistant reply. A small limit such as the latest four completed exchanges is sufficient for the lesson.
5. Also protect the actual token boundary: reserve the configured `max_new_tokens` within the 8,192-token window and reject an individually overlong user input or remove oldest complete exchanges until the prompt fits. A turn-count limit alone cannot guarantee that arbitrary input fits.
6. Keep deterministic generation and the existing pinned revision. Do not introduce streaming, persistence, another serving runtime, or another model for this lesson.
7. Frame the result accurately: the Python process stores text and sends it back to the model as context on every turn. The model itself does not retain state between generation calls or after the process exits.

## Replacement decision

Do not open the conditional replacement-model/runtime path. The current stack satisfies the required role formatting, bounded-context mechanics, editable system behavior, and a simple deterministic recall demonstration. Its uneven responses are a limitation to teach and design around, not a blocker to this lesson's outcome.
