import json
from pathlib import Path

import torch
from transformers import AutoModelForCausalLM, AutoTokenizer

MODEL_ID = "HuggingFaceTB/SmolLM2-360M-Instruct"
MODEL_REVISION = "a10cc1512eabd3dde888204e902eca88bddb4951"
SYSTEM_PROMPT = "You are a concise and friendly assistant."
MAX_EXCHANGES = 4
CONTEXT_TOKENS = 8192
MAX_NEW_TOKENS = 48
HISTORY_PATH = Path(__file__).with_name("conversation.json")


def new_history():
    return [{"role": "system", "content": SYSTEM_PROMPT}]


def load_history():
    if not HISTORY_PATH.exists():
        return new_history()

    with HISTORY_PATH.open(encoding="utf-8") as history_file:
        messages = json.load(history_file)
    exchanges = (len(messages) - 1) // 2
    print(f"Restored {exchanges} complete exchanges from {HISTORY_PATH.name}.")
    return messages


def save_history(messages):
    with HISTORY_PATH.open("w", encoding="utf-8") as history_file:
        json.dump(messages, history_file, indent=2)
        history_file.write("\n")


def clear_saved_history():
    HISTORY_PATH.unlink(missing_ok=True)


if not torch.cuda.is_available():
    raise RuntimeError(
        "CUDA is not available. Stop here and return to the DGX Spark readiness check."
    )

device = torch.device("cuda:0")
print(f"Using GPU: {torch.cuda.get_device_name(device)}")

tokenizer = AutoTokenizer.from_pretrained(MODEL_ID, revision=MODEL_REVISION)
model = AutoModelForCausalLM.from_pretrained(
    MODEL_ID,
    revision=MODEL_REVISION,
    dtype=torch.bfloat16,
).to(device)
print(f"Model device: {next(model.parameters()).device}")

model.generation_config.do_sample = False
model.generation_config.temperature = None
model.generation_config.top_p = None
model.generation_config.top_k = None


def count_prompt_tokens(messages):
    input_ids = tokenizer.apply_chat_template(
        messages,
        add_generation_prompt=True,
        tokenize=True,
        tokenizer_kwargs={"verbose": False},
    )
    return len(input_ids)


def fit_next_turn(messages, user_text):
    candidate = [message.copy() for message in messages]
    candidate.append({"role": "user", "content": user_text})
    removed_exchanges = 0

    while len(candidate) > 2 and (
        (len(candidate) - 2) // 2 >= MAX_EXCHANGES
        or count_prompt_tokens(candidate) + MAX_NEW_TOKENS > CONTEXT_TOKENS
    ):
        del candidate[1:3]
        removed_exchanges += 1

    if count_prompt_tokens(candidate) + MAX_NEW_TOKENS > CONTEXT_TOKENS:
        return None, 0

    return candidate, removed_exchanges


def generate_reply(messages):
    inputs = tokenizer.apply_chat_template(
        messages,
        add_generation_prompt=True,
        tokenize=True,
        return_dict=True,
        return_tensors="pt",
    ).to(device)
    outputs = model.generate(**inputs, max_new_tokens=MAX_NEW_TOKENS)
    return tokenizer.decode(
        outputs[0][inputs["input_ids"].shape[-1] :],
        skip_special_tokens=True,
    )


messages = load_history()
print("Chat ready. Type /reset to clear the conversation or /quit to exit.")

while True:
    try:
        user_text = input("\nYou: ").strip()
    except (EOFError, KeyboardInterrupt):
        print("\nChat ended.")
        break

    if not user_text:
        print("Enter a message, /reset, or /quit.")
        continue
    if user_text == "/quit":
        print("Chat ended.")
        break
    if user_text == "/reset":
        messages = new_history()
        clear_saved_history()
        print("Conversation reset. Saved history was removed; the system prompt is unchanged.")
        continue

    next_messages, removed_exchanges = fit_next_turn(messages, user_text)
    if next_messages is None:
        print("That message is too long to fit. Shorten it and try again.")
        print("Your existing conversation history is unchanged.")
        continue

    if removed_exchanges:
        label = "exchange" if removed_exchanges == 1 else "exchanges"
        print(
            f"Context limit reached. Removed {removed_exchanges} oldest complete {label}."
        )

    reply = generate_reply(next_messages)
    messages = next_messages
    messages.append({"role": "assistant", "content": reply})
    save_history(messages)
    print(f"Assistant: {reply}")
