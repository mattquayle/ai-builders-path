import { existsSync, readFileSync } from 'node:fs';

const lessons = [
	{
		path: 'src/content/docs/dgx-spark/check-that-your-spark-is-ready.mdx',
		terms: ['terminal', 'operating-system', 'nvidia-driver', 'gpu', 'ssh'],
	},
	{
		path: 'src/content/docs/dgx-spark/run-your-first-local-ai-model.mdx',
		terms: ['local-model', 'model-runtime', 'prompt', 'inference'],
	},
	{
		path: 'src/content/docs/dgx-spark/build-a-local-chatbot-with-conversation-history.mdx',
		terms: ['message-role', 'conversation-history', 'token', 'context-window'],
	},
	{
		path: 'src/content/docs/dgx-spark/save-and-resume-a-conversation.mdx',
		terms: ['conversation-history', 'persistence'],
	},
	{
		path: 'src/content/docs/dgx-spark/stream-a-local-chatbot-reply.mdx',
		terms: ['streaming'],
	},
];

const missingLinks = lessons.flatMap(({ path, terms }) => {
	const lesson = readFileSync(path, 'utf8');
	return terms.filter((id) => !lesson.includes(`<Term id="${id}">`)).map((id) => `${path}: ${id}`);
});
const requiredTerms = [...new Set(lessons.flatMap(({ terms }) => terms))];
const missingEntries = requiredTerms.filter((id) => !existsSync(`src/content/docs/glossary/${id}.mdx`));

if (missingLinks.length || missingEntries.length) {
	console.error('DGX Spark glossary contract failed.');
	if (missingLinks.length) console.error(`Missing Term links: ${missingLinks.join(', ')}`);
	if (missingEntries.length) console.error(`Missing glossary entries: ${missingEntries.join(', ')}`);
	process.exit(1);
}

console.log('DGX Spark glossary contract passed.');
