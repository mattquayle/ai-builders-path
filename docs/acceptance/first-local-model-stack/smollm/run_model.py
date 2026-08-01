import torch
from transformers import AutoModelForCausalLM, AutoTokenizer

MODEL_ID = "HuggingFaceTB/SmolLM2-360M-Instruct"
MODEL_REVISION = "a10cc1512eabd3dde888204e902eca88bddb4951"
PROMPT = "Explain in one short sentence why the Moon looks bright."

if not torch.cuda.is_available():
    raise RuntimeError("CUDA is not available. Stop and return to the readiness check.")

device = torch.device("cuda")
print(f"PyTorch: {torch.__version__}")
print(f"NVIDIA GPU: {torch.cuda.get_device_name(0)}")

tokenizer = AutoTokenizer.from_pretrained(MODEL_ID, revision=MODEL_REVISION)
model = AutoModelForCausalLM.from_pretrained(
    MODEL_ID,
    revision=MODEL_REVISION,
    torch_dtype=torch.bfloat16,
).to(device)
print(f"Model device: {next(model.parameters()).device}")

messages = [{"role": "user", "content": PROMPT}]
inputs = tokenizer.apply_chat_template(
    messages,
    add_generation_prompt=True,
    tokenize=True,
    return_dict=True,
    return_tensors="pt",
).to(device)
outputs = model.generate(**inputs, max_new_tokens=48, do_sample=False)
reply = tokenizer.decode(
    outputs[0][inputs["input_ids"].shape[-1] :],
    skip_special_tokens=True,
)
print(f"Prompt: {PROMPT}\nResponse: {reply}")
