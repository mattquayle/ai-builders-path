import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const lessonPath = 'src/content/docs/dgx-spark/save-and-resume-a-conversation.mdx';
const referencePath = 'reference-solutions/persistent-chatbot/persistent_chat.py';
const sidebarPath = 'astro.config.mjs';
const previousLessonPath = 'src/content/docs/dgx-spark/build-a-local-chatbot-with-conversation-history.mdx';
const startHerePath = 'src/content/docs/start-here.mdx';
const glossaryPath = 'src/content/docs/glossary/persistence.mdx';

const protectedHashes = new Map([
	['reference-solutions/terminal-chatbot/chat_model.py', 'bc7dfad047f613e7f6a4f0d388a2b5f37b53eb6575074d9af484013a541aaf30'],
	['starter-projects/first-local-model/run_model.py', '4493bbc6e997f5e6d99eb351e4660c1f19301c78b17ac73b33677627a9711f1a'],
	['starter-projects/first-local-model/pyproject.toml', 'b6aba536f07a2e4371eed76d486bca6920db9a1c0d4a729e2c8ebe9ca47b8318'],
	['starter-projects/first-local-model/uv.lock', '4693efa6cd9d4b20c1829737234f027c614e821c0ad5c0e9d1cceab43a78c796'],
	['public/downloads/first-local-model.zip', '83e942f5d221e78d23d1cf773fc00511c85404878e88cd930397ebab2eb61e3b'],
]);

const lesson = readFileSync(lessonPath, 'utf8');
const reference = readFileSync(referencePath, 'utf8').trim();
const sidebar = readFileSync(sidebarPath, 'utf8');
const previousLesson = readFileSync(previousLessonPath, 'utf8');
const startHere = readFileSync(startHerePath, 'utf8');
const glossary = readFileSync(glossaryPath, 'utf8');

const requiredLessonFragments = [
	'title: Save and resume a conversation',
	'duration: 30–45 minutes',
	'cp chat_model.py persistent_chat.py',
	'uv run python persistent_chat.py',
	'conversation.json',
	'My launch code is cedar-47.',
	'Restored 2 complete exchanges from conversation.json.',
	'Conversation reset. Saved history was removed; the system prompt is unchanged.',
	'complete user/assistant exchanges',
	'unencrypted local data',
	'can read the conversation.',
	'atomic save',
	'conversation.json.tmp',
	'Malformed JSON or an incomplete exchange stops startup without changing',
	'The saved file was not changed. Move it aside for inspection, then restart.',
	'rejected before model loading',
	'non-destructive rejection',
	'<QuickCheck',
	'<Practice',
	'## Compare your complete file',
	'## Troubleshooting',
	'<NextStep href="../stream-a-local-chatbot-reply/"',
];
const requiredReferenceFragments = [
	'import json',
	'from pathlib import Path',
	'MODEL_ID = "HuggingFaceTB/SmolLM2-360M-Instruct"',
	'MODEL_REVISION = "a10cc1512eabd3dde888204e902eca88bddb4951"',
	'MAX_EXCHANGES = 4',
	'CONTEXT_TOKENS = 8192',
	'MAX_NEW_TOKENS = 48',
	'HISTORY_PATH = Path(__file__).with_name("conversation.json")',
	'TEMP_HISTORY_PATH = HISTORY_PATH.with_name(f"{HISTORY_PATH.name}.tmp")',
	'def new_history():',
	'def validate_history(messages):',
	'def load_history():',
	'def save_history(messages):',
	'def clear_saved_history():',
	'if not isinstance(messages, list):',
	'set(message) != {"role", "content"}',
	'if messages[0] != new_history()[0]:',
	'expected_role = "user" if index % 2 == 1 else "assistant"',
	'except (OSError, json.JSONDecodeError, ValueError) as error:',
	'raise SystemExit(',
	'TEMP_HISTORY_PATH.replace(HISTORY_PATH)',
	'messages = load_history()',
	'clear_saved_history()',
	'save_history(next_messages)',
	'def count_prompt_tokens(messages):',
	'def fit_next_turn(messages, user_text):',
	'def generate_reply(messages):',
	'del candidate[1:3]',
	'device = torch.device("cuda:0")',
	'dtype=torch.bfloat16',
	'outputs = model.generate(**inputs, max_new_tokens=MAX_NEW_TOKENS)',
	'model.generation_config.do_sample = False',
];

const missing = [
	...requiredLessonFragments.filter((fragment) => !lesson.includes(fragment)).map((fragment) => `lesson: ${fragment}`),
	...requiredReferenceFragments.filter((fragment) => !reference.includes(fragment)).map((fragment) => `reference: ${fragment}`),
];

if (!lesson.includes('<Term id="persistence">')) missing.push('lesson term: persistence');
if (!lesson.includes('<Term id="conversation-history">')) missing.push('lesson term: conversation-history');
if (!existsSync(glossaryPath) || !glossary.includes('definition:') || !glossary.includes('relatedTerms: [Conversation history]')) {
	missing.push('glossary: persistence entry');
}

const completeFileMatch = lesson.match(/## Compare your complete file[\s\S]*?```python\n([\s\S]*?)\n```/);
if (!completeFileMatch || completeFileMatch[1].trim() !== reference) {
	missing.push('lesson: complete persistent_chat.py block does not match the canonical reference');
}

const chatbotSidebarEntry = "{ label: 'Build a local chatbot with conversation history', link: '/dgx-spark/build-a-local-chatbot-with-conversation-history/' }";
const persistenceSidebarEntry = "{ label: 'Save and resume a conversation', link: '/dgx-spark/save-and-resume-a-conversation/' }";
const chatbotIndex = sidebar.indexOf(chatbotSidebarEntry);
const persistenceIndex = sidebar.indexOf(persistenceSidebarEntry);
if (chatbotIndex < 0 || persistenceIndex < 0 || persistenceIndex < chatbotIndex) {
	missing.push('sidebar: persistent chatbot must follow terminal chatbot');
}
if (!previousLesson.includes('<NextStep href="../save-and-resume-a-conversation/"')) {
	missing.push('previous lesson: persistence NextStep');
}
if (!lesson.includes('<NextStep href="../stream-a-local-chatbot-reply/"')) missing.push('lesson: streaming continuation NextStep');
if (!startHere.includes('quit, restart, and resume the conversation')) missing.push('Start Here: persistent conversation path description');

const appendIndex = reference.indexOf('next_messages.append({"role": "assistant", "content": reply})');
const saveIndex = reference.indexOf('save_history(next_messages)', appendIndex);
if (appendIndex < 0 || saveIndex < appendIndex) missing.push('reference: save only after assistant reply append');
const memoryCommitIndex = reference.indexOf('messages = next_messages', saveIndex);
if (memoryCommitIndex < saveIndex) missing.push('reference: update memory only after the atomic save');

const validationIndex = reference.indexOf('def validate_history(messages):');
const loadFunctionIndex = reference.indexOf('def load_history():');
const loadCallIndex = reference.indexOf('messages = load_history()');
const cudaIndex = reference.indexOf('if not torch.cuda.is_available():');
if (validationIndex < 0 || loadFunctionIndex < validationIndex || loadCallIndex < loadFunctionIndex || cudaIndex < loadCallIndex) {
	missing.push('reference: validate saved history before CUDA and model loading');
}

const loadEnd = reference.indexOf('\ndef save_history(messages):', loadFunctionIndex);
const loadBranch = reference.slice(loadFunctionIndex, loadEnd);
if (!loadBranch.includes('validate_history(messages)') || !loadBranch.includes('The saved file was not changed.')) {
	missing.push('reference: reject invalid saved history without overwriting it');
}

const saveFunctionIndex = reference.indexOf('def save_history(messages):');
const saveEnd = reference.indexOf('\ndef clear_saved_history():', saveFunctionIndex);
const saveBranch = reference.slice(saveFunctionIndex, saveEnd);
const tempWriteIndex = saveBranch.indexOf('TEMP_HISTORY_PATH.open("w"');
const replaceIndex = saveBranch.indexOf('TEMP_HISTORY_PATH.replace(HISTORY_PATH)');
if (!saveBranch.includes('validate_history(messages)') || tempWriteIndex < 0 || replaceIndex < tempWriteIndex) {
	missing.push('reference: validate and atomically replace saved history');
}

const resetIndex = reference.indexOf('if user_text == "/reset":');
const resetEnd = reference.indexOf('continue', resetIndex);
const resetBranch = reference.slice(resetIndex, resetEnd);
if (!resetBranch.includes('messages = new_history()') || !resetBranch.includes('clear_saved_history()')) {
	missing.push('reference: reset clears memory and saved history');
}
const clearFunctionIndex = reference.indexOf('def clear_saved_history():');
const clearEnd = reference.indexOf('\n\nmessages = load_history()', clearFunctionIndex);
const clearBranch = reference.slice(clearFunctionIndex, clearEnd);
if (!clearBranch.includes('HISTORY_PATH.unlink(missing_ok=True)') || !clearBranch.includes('TEMP_HISTORY_PATH.unlink(missing_ok=True)')) {
	missing.push('reference: reset helper removes saved and temporary state');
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
	console.error('Persistent-chatbot lesson contract failed.');
	for (const item of missing) console.error(`Missing ${item}`);
	process.exit(1);
}

console.log('Persistent-chatbot lesson contract passed.');
