import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const lessonPath = 'src/content/docs/dgx-spark/stream-a-local-chatbot-reply.mdx';
const referencePath = 'reference-solutions/streaming-chatbot/streaming_chat.py';

const lesson = readFileSync(lessonPath, 'utf8');
const reference = readFileSync(referencePath, 'utf8').trim();

const requiredLessonFragments = [
	'title: Stream a local chatbot reply',
	'duration: 30–45 minutes',
	'Completion of Save and resume a conversation',
	'cp persistent_chat.py streaming_chat.py',
	'uv run python persistent_chat.py',
	'uv run python streaming_chat.py',
	'TextIteratorStreamer',
	'one standard-library `Thread`',
	'generation and display are separate jobs',
	'multiple increments',
	'one complete assistant message',
	'<QuickCheck',
	'<Practice',
	'## Compare your complete file',
	'## Troubleshooting',
	'<NextStep href="/"',
];
const requiredReferenceFragments = [
	'from threading import Thread',
	'from transformers import AutoModelForCausalLM, AutoTokenizer, TextIteratorStreamer',
	'def stream_reply(messages):',
	'"""Display generated text incrementally and return the complete reply."""',
	'streamer = TextIteratorStreamer(',
	'skip_prompt=True',
	'skip_special_tokens=True',
	'worker = Thread(target=model.generate, kwargs=generation_kwargs)',
	'worker.start()',
	'for fragment in streamer:',
	'print(fragment, end="", flush=True)',
	'worker.join()',
	'return "".join(fragments)',
	'reply = stream_reply(next_messages)',
	'next_messages.append({"role": "assistant", "content": reply})',
	'save_history(next_messages)',
	'MODEL_ID = "HuggingFaceTB/SmolLM2-360M-Instruct"',
	'MODEL_REVISION = "a10cc1512eabd3dde888204e902eca88bddb4951"',
	'device = torch.device("cuda:0")',
	'model.generation_config.do_sample = False',
];

const missing = [
	...requiredLessonFragments.filter((fragment) => !lesson.includes(fragment)).map((fragment) => `lesson: ${fragment}`),
	...requiredReferenceFragments.filter((fragment) => !reference.includes(fragment)).map((fragment) => `reference: ${fragment}`),
];

const completeFileMatch = lesson.match(/## Compare your complete file[\s\S]*?```python\n([\s\S]*?)\n```/);
if (!completeFileMatch || completeFileMatch[1].trim() !== reference) {
	missing.push('lesson: complete streaming_chat.py block does not match the canonical reference');
}

const threadImports = reference.match(/^from threading import Thread$/gm) ?? [];
const threadCreations = reference.match(/\bThread\(/g) ?? [];
if (threadImports.length !== 1 || threadCreations.length !== 1 || reference.includes('import threading')) {
	missing.push('reference: exactly one standard-library Thread worker');
}

const streamerIndex = reference.indexOf('streamer = TextIteratorStreamer(');
const workerStartIndex = reference.indexOf('worker.start()', streamerIndex);
const consumeIndex = reference.indexOf('for fragment in streamer:', workerStartIndex);
const joinIndex = reference.indexOf('worker.join()', consumeIndex);
const returnIndex = reference.indexOf('return "".join(fragments)', joinIndex);
if (
	streamerIndex < 0
	|| workerStartIndex < streamerIndex
	|| consumeIndex < workerStartIndex
	|| joinIndex < consumeIndex
	|| returnIndex < joinIndex
) {
	missing.push('reference: create streamer, start worker, consume fragments, join worker, then return reply');
}

if (reference.includes('def generate_reply(messages):') || reference.includes('outputs = model.generate(')) {
	missing.push('reference: blocking generate_reply implementation was not replaced');
}

const compile = spawnSync('python3', ['-m', 'py_compile', referencePath], {
	encoding: 'utf8',
});
if (compile.status !== 0) missing.push(`reference does not compile: ${compile.stderr.trim()}`);

if (missing.length) {
	console.error('Streaming-chatbot lesson contract failed.');
	for (const item of missing) console.error(`Missing ${item}`);
	process.exit(1);
}

console.log('Streaming-chatbot lesson contract passed.');
