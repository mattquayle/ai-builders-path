import { existsSync, readFileSync } from 'node:fs';

const lessonPath = 'src/content/docs/dgx-spark/check-that-your-spark-is-ready.mdx';
const requiredTerms = ['terminal', 'operating-system', 'nvidia-driver', 'gpu', 'ssh'];
const lesson = readFileSync(lessonPath, 'utf8');

const missingLinks = requiredTerms.filter((id) => !lesson.includes(`<Term id="${id}">`));
const missingEntries = requiredTerms.filter((id) => !existsSync(`src/content/docs/glossary/${id}.mdx`));

if (missingLinks.length || missingEntries.length) {
	console.error('DGX Spark glossary contract failed.');
	if (missingLinks.length) console.error(`Missing Term links: ${missingLinks.join(', ')}`);
	if (missingEntries.length) console.error(`Missing glossary entries: ${missingEntries.join(', ')}`);
	process.exit(1);
}

console.log('DGX Spark glossary contract passed.');
