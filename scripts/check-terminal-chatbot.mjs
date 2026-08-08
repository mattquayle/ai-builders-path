import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const lessonPath = 'src/content/docs/dgx-spark/build-a-local-chatbot-with-conversation-history.mdx';
const referencePath = 'reference-solutions/terminal-chatbot/chat_model.py';
const sidebarPath = 'astro.config.mjs';
const previousLessonPath = 'src/content/docs/dgx-spark/run-your-first-local-ai-model.mdx';

const protectedHashes = new Map([
	['starter-projects/first-local-model/run_model.py', '4493bbc6e997f5e6d99eb351e4660c1f19301c78b17ac73b33677627a9711f1a'],
	['starter-projects/first-local-model/pyproject.toml', 'b6aba536f07a2e4371eed76d486bca6920db9a1c0d4a729e2c8ebe9ca47b8318'],
	['starter-projects/first-local-model/uv.lock', '4693efa6cd9d4b20c1829737234f027c614e821c0ad5c0e9d1cceab43a78c796'],
	['public/downloads/first-local-model.zip', '83e942f5d221e78d23d1cf773fc00511c85404878e88cd930397ebab2eb61e3b'],
]);

const lesson = readFileSync(lessonPath, 'utf8');
const reference = readFileSync(referencePath, 'utf8').trim();
const sidebar = readFileSync(sidebarPath, 'utf8');
const previousLesson = readFileSync(previousLessonPath, 'utf8');

const requiredLessonFragments = [
	'title: Build a local chatbot with conversation history',
	'duration: 30–45 minutes',
	'Basic Python',
	'uv run python run_model.py',
	'cp run_model.py chat_model.py',
	'uv run python chat_model.py',
	'My name is Maya.',
	'What is my name?',
	'You are a pirate. Answer like a pirate.',
	'MAX_EXCHANGES` from `4` to `2`',
	'<QuickCheck',
	'<Practice',
	'<NextStep href="../save-and-resume-a-conversation/"',
	'## Compare your complete file',
];
const requiredTermIds = ['message-role', 'conversation-history', 'token', 'context-window'];
const requiredReferenceFragments = [
	'MODEL_ID = "HuggingFaceTB/SmolLM2-360M-Instruct"',
	'MODEL_REVISION = "a10cc1512eabd3dde888204e902eca88bddb4951"',
	'MAX_EXCHANGES = 4',
	'CONTEXT_TOKENS = 8192',
	'MAX_NEW_TOKENS = 48',
	'def count_prompt_tokens(messages):',
	'def fit_next_turn(messages, user_text):',
	'def generate_reply(messages):',
	'tokenizer_kwargs={"verbose": False}',
	'if user_text == "/reset":',
	'if user_text == "/quit":',
	'model.generation_config.do_sample = False',
	'count_prompt_tokens(candidate) + MAX_NEW_TOKENS > CONTEXT_TOKENS',
	'del candidate[1:3]',
];

const missing = [
	...requiredLessonFragments.filter((fragment) => !lesson.includes(fragment)).map((fragment) => `lesson: ${fragment}`),
	...requiredTermIds.filter((id) => !lesson.includes(`<Term id="${id}">`)).map((id) => `lesson term: ${id}`),
	...requiredTermIds.filter((id) => !existsSync(`src/content/docs/glossary/${id}.mdx`)).map((id) => `glossary entry: ${id}`),
	...requiredReferenceFragments.filter((fragment) => !reference.includes(fragment)).map((fragment) => `reference: ${fragment}`),
];

const completeFileMatch = lesson.match(/## Compare your complete file[\s\S]*?```python\n([\s\S]*?)\n```/);
if (!completeFileMatch || completeFileMatch[1].trim() !== reference) {
	missing.push('lesson: complete chat_model.py block does not match the canonical reference');
}

if (!sidebar.includes("{ label: 'Build a local chatbot with conversation history', link: '/dgx-spark/build-a-local-chatbot-with-conversation-history/' }")) {
	missing.push('sidebar: terminal chatbot lesson entry');
}
if (!previousLesson.includes('<NextStep href="../build-a-local-chatbot-with-conversation-history/"')) {
	missing.push('previous lesson: chatbot NextStep');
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
	console.error('Terminal-chatbot lesson contract failed.');
	for (const item of missing) console.error(`Missing ${item}`);
	process.exit(1);
}

console.log('Terminal-chatbot lesson contract passed.');
