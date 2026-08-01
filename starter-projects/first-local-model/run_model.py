import torch
from transformers import AutoModelForCausalLM, AutoTokenizer

MODEL_ID = "HuggingFaceTB/SmolLM2-360M-Instruct"
MODEL_REVISION = "a10cc1512eabd3dde888204e902eca88bddb4951"

# Change only the words between the quotation marks, then save the file.
PROMPT = "Explain in one short sentence why leaves look green."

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

messages = [{"role": "user", "content": PROMPT}]
inputs = tokenizer.apply_chat_template(
    messages,
    add_generation_prompt=True,
    tokenize=True,
    return_dict=True,
    return_tensors="pt",
).to(device)
outputs = model.generate(**inputs, max_new_tokens=48)
reply = tokenizer.decode(
    outputs[0][inputs["input_ids"].shape[-1] :],
    skip_special_tokens=True,
)

print(f"Prompt: {PROMPT}")
print(f"Response: {reply}")
