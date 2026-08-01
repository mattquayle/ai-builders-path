"""PROTOTYPE — pure state transitions for a bounded terminal chat."""

from collections.abc import Callable
from copy import deepcopy
from typing import Any

Message = dict[str, str]
State = dict[str, Any]
TokenCounter = Callable[[list[Message]], int]


def new_chat(system_prompt: str) -> State:
    return {
        "system_prompt": system_prompt,
        "exchanges": [],
        "dropped_exchanges": 0,
        "reset_count": 0,
        "last_event": "Started a new session.",
    }


def prompt_messages(state: State, pending_user: str | None = None) -> list[Message]:
    messages = [{"role": "system", "content": state["system_prompt"]}]
    for exchange in state["exchanges"]:
        messages.append({"role": "user", "content": exchange["user"]})
        messages.append({"role": "assistant", "content": exchange["assistant"]})
    if pending_user is not None:
        messages.append({"role": "user", "content": pending_user})
    return messages


def prepare_turn(
    state: State,
    user_text: str,
    *,
    count_tokens: TokenCounter,
    max_exchanges: int,
    context_tokens: int,
    reserved_reply_tokens: int,
) -> tuple[State, list[Message] | None]:
    """Drop oldest complete exchanges until the next prompt fits.

    Return ``None`` for the prompt when the new user message cannot fit even after all
    prior exchanges have been removed. The original state is never mutated.
    """

    candidate = deepcopy(state)
    dropped_now = 0

    while candidate["exchanges"] and (
        len(candidate["exchanges"]) >= max_exchanges
        or count_tokens(prompt_messages(candidate, user_text)) + reserved_reply_tokens
        > context_tokens
    ):
        candidate["exchanges"].pop(0)
        dropped_now += 1

    prompt = prompt_messages(candidate, user_text)
    used_tokens = count_tokens(prompt)
    if used_tokens + reserved_reply_tokens > context_tokens:
        rejected = deepcopy(state)
        rejected["last_event"] = (
            "Rejected the user message: it cannot fit with the system prompt and "
            "reserved reply space."
        )
        return rejected, None

    candidate["dropped_exchanges"] += dropped_now
    candidate["last_event"] = (
        f"Prepared a turn; removed {dropped_now} oldest complete exchange(s)."
    )
    return candidate, prompt


def finish_turn(state: State, user_text: str, assistant_text: str) -> State:
    candidate = deepcopy(state)
    candidate["exchanges"].append(
        {"user": user_text, "assistant": assistant_text}
    )
    candidate["last_event"] = "Stored one complete user/assistant exchange."
    return candidate


def reset_chat(state: State) -> State:
    candidate = new_chat(state["system_prompt"])
    candidate["dropped_exchanges"] = state["dropped_exchanges"]
    candidate["reset_count"] = state["reset_count"] + 1
    candidate["last_event"] = (
        "Cleared user/assistant history; preserved the system message."
    )
    return candidate
