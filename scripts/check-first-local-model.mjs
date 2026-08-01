import { readFileSync } from 'node:fs';

const lessonPath = 'src/content/docs/dgx-spark/run-your-first-local-ai-model.mdx';
const projectPath = 'starter-projects/first-local-model';
const lesson = readFileSync(lessonPath, 'utf8');
const script = readFileSync(`${projectPath}/run_model.py`, 'utf8');
const project = readFileSync(`${projectPath}/pyproject.toml`, 'utf8');
const lock = readFileSync(`${projectPath}/uv.lock`, 'utf8');

const requiredLessonFragments = [
	'first-local-model.zip',
	'uv sync --locked',
	'uv run python run_model.py',
	'Using GPU: NVIDIA GB10',
	'Model device: cuda:0',
	'<QuickCheck',
	'<Practice',
	'<NextStep',
];
const requiredScriptFragments = [
	'MODEL_ID = "HuggingFaceTB/SmolLM2-360M-Instruct"',
	'MODEL_REVISION = "a10cc1512eabd3dde888204e902eca88bddb4951"',
	'PROMPT = "Explain in one short sentence why leaves look green."',
	'if not torch.cuda.is_available()',
	'torch.device("cuda:0")',
	'dtype=torch.bfloat16',
	'max_new_tokens=48',
];
const requiredProjectFragments = [
	'requires-python = "==3.12.*"',
	'"torch==2.12.1+cu130"',
	'"transformers==4.57.6"',
	'required-version = ">=0.9,<0.13"',
	'url = "https://download.pytorch.org/whl/cu130"',
];
const requiredLockFragments = [
	'name = "first-local-model"',
	'name = "torch"\nversion = "2.12.1+cu130"',
	'name = "transformers"\nversion = "4.57.6"',
	'https://download.pytorch.org/whl/cu130',
];

const missing = [
	...requiredLessonFragments.filter((fragment) => !lesson.includes(fragment)).map((fragment) => `lesson: ${fragment}`),
	...requiredScriptFragments.filter((fragment) => !script.includes(fragment)).map((fragment) => `script: ${fragment}`),
	...requiredProjectFragments.filter((fragment) => !project.includes(fragment)).map((fragment) => `project: ${fragment}`),
	...requiredLockFragments.filter((fragment) => !lock.includes(fragment)).map((fragment) => `lock: ${fragment}`),
];

if (missing.length) {
	console.error('First-local-model lesson contract failed.');
	for (const item of missing) console.error(`Missing ${item}`);
	process.exit(1);
}

console.log('First-local-model lesson contract passed.');
