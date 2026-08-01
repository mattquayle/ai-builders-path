"""PROTOTYPE — drive bounded conversational state in a lightweight TUI."""

import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from chat_state import (  # noqa: E402
    finish_turn,
    new_chat,
    prepare_turn,
    prompt_messages,
    reset_chat,
)

SYSTEM_PROMPT = "You are a concise and friendly assistant."
MAX_EXCHANGES = 4
CONTEXT_TOKENS = 120
RESERVED_REPLY_TOKENS = 24

BOLD = "\x1b[1m"
DIM = "\x1b[2m"
RESET = "\x1b[0m"


def rough_token_count(messages: list[dict[str, str]]) -> int:
    """Cheap prototype stand-in for tokenizer.apply_chat_template token counts."""

    return 4 + sum(4 + len(message["content"].split()) for message in messages)


def simulated_reply(messages: list[dict[str, str]]) -> str:
    """Simulate only enough behavior to judge history and reset interactions."""

    latest = messages[-1]["content"]
    if latest.casefold().strip(" ?.!") == "what is my name":
        for message in reversed(messages[:-1]):
            match = re.search(r"my name is ([A-Za-z'-]+)", message["content"], re.I)
            if match:
                return f"Your name is {match.group(1)}."
        return "I do not have your name in this conversation."
    match = re.search(r"my name is ([A-Za-z'-]+)", latest, re.I)
    if match:
        return f"Hello, {match.group(1)}."
    return f"I received: {latest}"


def render(state: dict, transient: str = "") -> None:
    print("\033[2J\033[H", end="")
    messages = prompt_messages(state)
    used = rough_token_count(messages)

    print(f"{BOLD}PROTOTYPE — bounded terminal chat{RESET}")
    print(f"{DIM}Replies are simulated; state transitions are real.{RESET}\n")
    print(f"{BOLD}System message:{RESET} {state['system_prompt']}")
    print(
        f"{BOLD}History:{RESET} {len(state['exchanges'])}/{MAX_EXCHANGES} "
        "complete exchanges"
    )
    print(
        f"{BOLD}Prompt budget:{RESET} {used}/{CONTEXT_TOKENS} tokens "
        f"{DIM}(plus {RESERVED_REPLY_TOKENS} reserved for a reply){RESET}"
    )
    print(
        f"{BOLD}Lifetime state:{RESET} {state['dropped_exchanges']} dropped, "
        f"{state['reset_count']} reset(s)"
    )
    print(f"{BOLD}Last transition:{RESET} {state['last_event']}")
    if transient:
        print(f"{BOLD}Notice:{RESET} {transient}")

    print(f"\n{BOLD}Messages sent to the model on the next turn{RESET}")
    for message in messages:
        print(f"{DIM}{message['role']:>9}:{RESET} {message['content']}")

    print(
        f"\n{BOLD}Enter text{RESET} to chat  "
        f"{BOLD}/reset{RESET} clear history  {BOLD}/quit{RESET} exit"
    )


def main() -> None:
    state = new_chat(SYSTEM_PROMPT)
    notice = ""

    while True:
        render(state, notice)
        notice = ""
        try:
            user_text = input(f"\n{BOLD}You >{RESET} ").strip()
        except (EOFError, KeyboardInterrupt):
            print()
            return

        if not user_text:
            notice = "Empty input was ignored."
            continue
        if user_text == "/quit":
            return
        if user_text == "/reset":
            state = reset_chat(state)
            continue

        state, prompt = prepare_turn(
            state,
            user_text,
            count_tokens=rough_token_count,
            max_exchanges=MAX_EXCHANGES,
            context_tokens=CONTEXT_TOKENS,
            reserved_reply_tokens=RESERVED_REPLY_TOKENS,
        )
        if prompt is None:
            notice = "Shorten the message and try again. History was not changed."
            continue

        reply = simulated_reply(prompt)
        state = finish_turn(state, user_text, reply)


if __name__ == "__main__":
    main()
