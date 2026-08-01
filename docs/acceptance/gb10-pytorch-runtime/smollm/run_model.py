import torch
from transformers import AutoModelForCausalLM, AutoTokenizer

MODEL_ID = "HuggingFaceTB/SmolLM2-360M-Instruct"
MODEL_REVISION = "a10cc1512eabd3dde888204e902eca88bddb4951"
PROMPT = "Explain in one short sentence why the Moon looks bright."

if not torch.cuda.is_available():
    raise RuntimeError("CUDA is not available. Stop and return to the readiness check.")

device = torch.device("cuda")
print(f"PyTorch: {torch.__version__}")
print(f"PyTorch CUDA: {torch.version.cuda}")
print(f"NVIDIA GPU: {torch.cuda.get_device_name(0)}")
print(f"Device capability: {torch.cuda.get_device_capability(0)}")
print(f"Compiled architectures: {torch.cuda.get_arch_list()}")
cuda_sum = torch.arange(1, 5, device=device).sum()
torch.cuda.synchronize()
print(f"CUDA tensor sum: {cuda_sum.item()}")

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
print(f"Prompt: {PROMPT}\nResponse: {reply}")
