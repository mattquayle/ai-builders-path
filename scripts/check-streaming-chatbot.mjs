import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const lessonPath = 'src/content/docs/dgx-spark/stream-a-local-chatbot-reply.mdx';
const referencePath = 'reference-solutions/streaming-chatbot/streaming_chat.py';
const sidebarPath = 'astro.config.mjs';
const previousLessonPath = 'src/content/docs/dgx-spark/save-and-resume-a-conversation.mdx';
const startHerePath = 'src/content/docs/start-here.mdx';
const glossaryPath = 'src/content/docs/glossary/streaming.mdx';
const glossaryContractPath = 'scripts/check-dgx-spark-glossary.mjs';

const lesson = readFileSync(lessonPath, 'utf8');
const reference = readFileSync(referencePath, 'utf8').trim();
const sidebar = readFileSync(sidebarPath, 'utf8');
const previousLesson = readFileSync(previousLessonPath, 'utf8');
const startHere = readFileSync(startHerePath, 'utf8');
const glossary = readFileSync(glossaryPath, 'utf8');
const glossaryContract = readFileSync(glossaryContractPath, 'utf8');

const protectedHashes = new Map([
	['reference-solutions/persistent-chatbot/persistent_chat.py', 'b0d3beca7cb95ddcc1e39dacfcccc0a13f022b322ce0e4dbb26b7f7f00ab07c7'],
	['reference-solutions/terminal-chatbot/chat_model.py', 'bc7dfad047f613e7f6a4f0d388a2b5f37b53eb6575074d9af484013a541aaf30'],
	['starter-projects/first-local-model/run_model.py', '4493bbc6e997f5e6d99eb351e4660c1f19301c78b17ac73b33677627a9711f1a'],
	['starter-projects/first-local-model/pyproject.toml', 'b6aba536f07a2e4371eed76d486bca6920db9a1c0d4a729e2c8ebe9ca47b8318'],
	['starter-projects/first-local-model/uv.lock', '4693efa6cd9d4b20c1829737234f027c614e821c0ad5c0e9d1cceab43a78c796'],
	['public/downloads/first-local-model.zip', '83e942f5d221e78d23d1cf773fc00511c85404878e88cd930397ebab2eb61e3b'],
]);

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
	'<Term id="streaming">streaming</Term>',
	'Streaming changes when text is displayed, not what the model remembers.',
	'multiple increments',
	'one complete assistant message',
	'Verify restart and reset behavior',
	'committed to `messages` until `stream_reply` returns a complete successful reply',
	'Generation fails after part of a reply appears',
	'Saved state is malformed or incomplete',
	'The environment or model cache is missing',
	'The model uses different wording than expected',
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
	'generation_errors = []',
	'def generate():',
	'except BaseException as error:',
	'generation_errors.append(error)',
	'streamer.end()',
	'worker = Thread(target=generate)',
	'worker.start()',
	'for fragment in streamer:',
	'print(fragment, end="", flush=True)',
	'worker.join()',
	'if generation_errors:',
	'"Reply generation failed; conversation history was not changed."',
	'reply = "".join(fragments)',
	'return reply',
	'reply = stream_reply(next_messages)',
	'next_messages.append({"role": "assistant", "content": reply})',
	'save_history(next_messages)',
	'MODEL_ID = "HuggingFaceTB/SmolLM2-360M-Instruct"',
	'MODEL_REVISION = "a10cc1512eabd3dde888204e902eca88bddb4951"',
	'MAX_EXCHANGES = 4',
	'CONTEXT_TOKENS = 8192',
	'MAX_NEW_TOKENS = 48',
	'device = torch.device("cuda:0")',
	'dtype=torch.bfloat16',
	'model.generation_config.do_sample = False',
	'model.generation_config.temperature = None',
	'model.generation_config.top_p = None',
	'model.generation_config.top_k = None',
	'messages = load_history()',
	'TEMP_HISTORY_PATH.replace(HISTORY_PATH)',
	'clear_saved_history()',
	'del candidate[1:3]',
];

const missing = [
	...requiredLessonFragments.filter((fragment) => !lesson.includes(fragment)).map((fragment) => `lesson: ${fragment}`),
	...requiredReferenceFragments.filter((fragment) => !reference.includes(fragment)).map((fragment) => `reference: ${fragment}`),
];

const completeFileMatch = lesson.match(/## Compare your complete file[\s\S]*?```python\n([\s\S]*?)\n```/);
if (!completeFileMatch || completeFileMatch[1].trim() !== reference) {
	missing.push('lesson: complete streaming_chat.py block does not match the canonical reference');
}

const expectedLessonInventory = [
	{
		path: 'src/content/docs/dgx-spark/check-that-your-spark-is-ready.mdx',
		sidebar: "{ label: 'Check that your DGX Spark is ready', link: '/dgx-spark/check-that-your-spark-is-ready/' }",
	},
	{
		path: 'src/content/docs/dgx-spark/run-your-first-local-ai-model.mdx',
		sidebar: "{ label: 'Run your first local AI model', link: '/dgx-spark/run-your-first-local-ai-model/' }",
	},
	{
		path: 'src/content/docs/dgx-spark/build-a-local-chatbot-with-conversation-history.mdx',
		sidebar: "{ label: 'Build a local chatbot with conversation history', link: '/dgx-spark/build-a-local-chatbot-with-conversation-history/' }",
	},
	{
		path: 'src/content/docs/dgx-spark/save-and-resume-a-conversation.mdx',
		sidebar: "{ label: 'Save and resume a conversation', link: '/dgx-spark/save-and-resume-a-conversation/' }",
	},
	{
		path: lessonPath,
		sidebar: "{ label: 'Stream a local chatbot reply', link: '/dgx-spark/stream-a-local-chatbot-reply/' }",
	},
];

let previousSidebarIndex = -1;
for (const { path, sidebar: sidebarEntry } of expectedLessonInventory) {
	const sidebarIndex = sidebar.indexOf(sidebarEntry);
	if (sidebarIndex < 0 || sidebarIndex <= previousSidebarIndex) {
		missing.push(`sidebar: expected ordered lesson entry: ${path}`);
	}
	previousSidebarIndex = sidebarIndex;
	if (!glossaryContract.includes(`path: '${path}'`)) {
		missing.push(`glossary contract: expected lesson inventory entry: ${path}`);
	}
}

if (!previousLesson.includes('<NextStep href="../stream-a-local-chatbot-reply/"')) {
	missing.push('previous lesson: streaming NextStep');
}
if (!previousLesson.includes('retained persistent chatbot is your known-working baseline')) {
	missing.push('previous lesson: retained persistence baseline reason');
}
if (!lesson.includes('<NextStep href="/"')) missing.push('lesson: root endpoint NextStep');
if (
	!startHere.includes('quit, restart, and resume the conversation')
	|| !startHere.includes('displays each local reply incrementally')
	|| !startHere.includes('while it is generated')
) {
	missing.push('Start Here: five-lesson persistence and streaming path description');
}
for (const fragment of [
	'title: Streaming',
	'kind: glossary',
	'term: Streaming',
	'definition: Making generated reply text available incrementally instead of waiting for the complete reply.',
	'aliases: [Response streaming]',
	'relatedTerms: [Inference, Persistence]',
	'does not give the model memory',
	'complete conversation exchange',
]) {
	if (!glossary.includes(fragment)) missing.push(`glossary: ${fragment}`);
}
if (!glossaryContract.includes("terms: ['streaming']")) {
	missing.push('glossary contract: streaming term registration');
}

const threadImports = reference.match(/^from threading import Thread$/gm) ?? [];
const threadCreations = reference.match(/\bThread\(/g) ?? [];
if (threadImports.length !== 1 || threadCreations.length !== 1 || reference.includes('import threading')) {
	missing.push('reference: exactly one standard-library Thread worker');
}

const streamerIndex = reference.indexOf('streamer = TextIteratorStreamer(');
const threadIndex = reference.indexOf('worker = Thread(target=generate)', streamerIndex);
const workerStartIndex = reference.indexOf('worker.start()', streamerIndex);
const consumeIndex = reference.indexOf('for fragment in streamer:', workerStartIndex);
const joinIndex = reference.indexOf('worker.join()', consumeIndex);
const errorIndex = reference.indexOf('if generation_errors:', joinIndex);
const assemblyIndex = reference.indexOf('reply = "".join(fragments)', errorIndex);
const returnIndex = reference.indexOf('return reply', assemblyIndex);
if (
	streamerIndex < 0
	|| threadIndex < streamerIndex
	|| workerStartIndex < threadIndex
	|| consumeIndex < workerStartIndex
	|| joinIndex < consumeIndex
	|| errorIndex < joinIndex
	|| assemblyIndex < errorIndex
	|| returnIndex < assemblyIndex
) {
	missing.push('reference: create streamer, start worker, consume fragments, join worker, handle errors, assemble reply, then return');
}

if (reference.includes('def generate_reply(messages):') || reference.includes('outputs = model.generate(')) {
	missing.push('reference: blocking generate_reply implementation was not replaced');
}

const appendIndex = reference.indexOf('next_messages.append({"role": "assistant", "content": reply})', returnIndex);
const saveIndex = reference.indexOf('save_history(next_messages)', appendIndex);
const memoryCommitIndex = reference.indexOf('messages = next_messages', saveIndex);
if (appendIndex < returnIndex || saveIndex < appendIndex || memoryCommitIndex < saveIndex) {
	missing.push('reference: append complete reply, atomically save it, then commit in-memory history');
}

const loadCallIndex = reference.indexOf('messages = load_history()');
const cudaIndex = reference.indexOf('if not torch.cuda.is_available():');
const tokenizerIndex = reference.indexOf('tokenizer = AutoTokenizer.from_pretrained(');
if (loadCallIndex < 0 || cudaIndex < loadCallIndex || tokenizerIndex < cudaIndex) {
	missing.push('reference: load and validate saved state before CUDA and model setup');
}

const saveFunctionIndex = reference.indexOf('def save_history(messages):');
const saveFunctionEnd = reference.indexOf('\ndef clear_saved_history():', saveFunctionIndex);
const saveFunction = reference.slice(saveFunctionIndex, saveFunctionEnd);
const tempWriteIndex = saveFunction.indexOf('TEMP_HISTORY_PATH.open("w"');
const replaceIndex = saveFunction.indexOf('TEMP_HISTORY_PATH.replace(HISTORY_PATH)');
if (!saveFunction.includes('validate_history(messages)') || tempWriteIndex < 0 || replaceIndex < tempWriteIndex) {
	missing.push('reference: validate and atomically replace complete saved history');
}

const resetIndex = reference.indexOf('if user_text == "/reset":');
const resetEnd = reference.indexOf('continue', resetIndex);
const resetBranch = reference.slice(resetIndex, resetEnd);
if (!resetBranch.includes('messages = new_history()') || !resetBranch.includes('clear_saved_history()')) {
	missing.push('reference: reset clears in-memory and saved history');
}

const validateIndex = reference.indexOf('def validate_history(messages):');
const validateEnd = reference.indexOf('\ndef load_history():', validateIndex);
const validateFunction = reference.slice(validateIndex, validateEnd);
if (
	!validateFunction.includes('if len(messages) % 2 == 0:')
	|| !validateFunction.includes('expected_role = "user" if index % 2 == 1 else "assistant"')
) {
	missing.push('reference: saved history contains only complete alternating exchanges');
}

for (const fragment of [
	'MODEL_ID = "HuggingFaceTB/SmolLM2-360M-Instruct"',
	'MODEL_REVISION = "a10cc1512eabd3dde888204e902eca88bddb4951"',
	'MAX_EXCHANGES = 4',
	'CONTEXT_TOKENS = 8192',
	'MAX_NEW_TOKENS = 48',
	'device = torch.device("cuda:0")',
	'dtype=torch.bfloat16',
	'model.generation_config.do_sample = False',
	'model.generation_config.temperature = None',
	'model.generation_config.top_p = None',
	'model.generation_config.top_k = None',
]) {
	if (reference.split(fragment).length !== 2) missing.push(`reference: pinned runtime setting drifted: ${fragment}`);
}

for (const [path, expectedHash] of protectedHashes) {
	const actualHash = createHash('sha256').update(readFileSync(path)).digest('hex');
	if (actualHash !== expectedHash) missing.push(`protected artifact changed: ${path}`);
}

const compile = spawnSync('python3', ['-c', `from pathlib import Path; source = Path(${JSON.stringify(referencePath)}).read_text(); compile(source, ${JSON.stringify(referencePath)}, 'exec')`], {
	encoding: 'utf8',
});
if (compile.status !== 0) missing.push(`reference does not compile: ${compile.stderr.trim()}`);

if (missing.length) {
	console.error('Streaming-chatbot lesson contract failed.');
	for (const item of missing) console.error(`Missing ${item}`);
	process.exit(1);
}

console.log('Streaming-chatbot lesson contract passed.');
