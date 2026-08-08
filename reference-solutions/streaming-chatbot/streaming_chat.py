import json
from pathlib import Path
from threading import Thread

import torch
from transformers import AutoModelForCausalLM, AutoTokenizer, TextIteratorStreamer

MODEL_ID = "HuggingFaceTB/SmolLM2-360M-Instruct"
MODEL_REVISION = "a10cc1512eabd3dde888204e902eca88bddb4951"
SYSTEM_PROMPT = "You are a concise and friendly assistant."
MAX_EXCHANGES = 4
CONTEXT_TOKENS = 8192
MAX_NEW_TOKENS = 48
HISTORY_PATH = Path(__file__).with_name("conversation.json")
TEMP_HISTORY_PATH = HISTORY_PATH.with_name(f"{HISTORY_PATH.name}.tmp")


def new_history():
    return [{"role": "system", "content": SYSTEM_PROMPT}]


def validate_history(messages):
    if not isinstance(messages, list):
        raise ValueError("the top-level value must be a list of messages")
    if not messages:
        raise ValueError("the message list must begin with the system message")

    for index, message in enumerate(messages):
        if not isinstance(message, dict) or set(message) != {"role", "content"}:
            raise ValueError(
                f"message {index} must contain only string role and content fields"
            )
        if not isinstance(message["role"], str) or not isinstance(
            message["content"], str
        ):
            raise ValueError(f"message {index} role and content must be strings")

    if messages[0] != new_history()[0]:
        raise ValueError("message 0 must be the unchanged system message")
    if len(messages) % 2 == 0:
        raise ValueError("history must contain complete user/assistant exchanges")

    for index, message in enumerate(messages[1:], start=1):
        expected_role = "user" if index % 2 == 1 else "assistant"
        if message["role"] != expected_role:
            raise ValueError(f"message {index} must have role {expected_role!r}")


def load_history():
    if not HISTORY_PATH.exists():
        return new_history()

    try:
        with HISTORY_PATH.open(encoding="utf-8") as history_file:
            messages = json.load(history_file)
        validate_history(messages)
    except (OSError, json.JSONDecodeError, ValueError) as error:
        raise SystemExit(
            f"Cannot load {HISTORY_PATH.name}: {error}\n"
            "The saved file was not changed. Move it aside for inspection, then restart."
        ) from error

    exchanges = (len(messages) - 1) // 2
    print(f"Restored {exchanges} complete exchanges from {HISTORY_PATH.name}.")
    return messages


def save_history(messages):
    validate_history(messages)
    with TEMP_HISTORY_PATH.open("w", encoding="utf-8") as history_file:
        json.dump(messages, history_file, indent=2)
        history_file.write("\n")
    TEMP_HISTORY_PATH.replace(HISTORY_PATH)


def clear_saved_history():
    HISTORY_PATH.unlink(missing_ok=True)
    TEMP_HISTORY_PATH.unlink(missing_ok=True)


messages = load_history()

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


def stream_reply(messages):
    """Display generated text incrementally and return the complete reply."""
    inputs = tokenizer.apply_chat_template(
        messages,
        add_generation_prompt=True,
        tokenize=True,
        return_dict=True,
        return_tensors="pt",
    ).to(device)
    streamer = TextIteratorStreamer(
        tokenizer,
        skip_prompt=True,
        skip_special_tokens=True,
    )
    generation_kwargs = {
        **inputs,
        "max_new_tokens": MAX_NEW_TOKENS,
        "streamer": streamer,
    }
    generation_errors = []

    def generate():
        try:
            model.generate(**generation_kwargs)
        except BaseException as error:
            generation_errors.append(error)
            streamer.end()

    worker = Thread(target=generate)
    worker.start()

    fragments = []
    print("Assistant: ", end="", flush=True)
    try:
        for fragment in streamer:
            fragments.append(fragment)
            print(fragment, end="", flush=True)
    finally:
        print()
        worker.join()

    if generation_errors:
        raise RuntimeError(
            "Reply generation failed; conversation history was not changed."
        ) from generation_errors[0]

    reply = "".join(fragments)
    return reply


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

    reply = stream_reply(next_messages)
    next_messages.append({"role": "assistant", "content": reply})
    save_history(next_messages)
    messages = next_messages
