import { readFileSync } from 'node:fs';

const config = readFileSync('astro.config.mjs', 'utf8');
const index = readFileSync('src/content/docs/glossary/index.mdx', 'utf8');
const component = readFileSync('src/components/site/GlossaryIndex.astro', 'utf8');

const requirements = [
	['a Glossary sidebar group', "label: 'Glossary'"],
	['automatic glossary navigation', "autogenerate: { directory: 'glossary' }"],
	['a Glossary overview link', "link: '/glossary/'"],
	['a hidden overview entry', 'hidden: true'],
	['a dynamic glossary index', "getCollection('docs'"],
];

const missing = requirements.filter(([label, text]) => {
	const source = label === 'a hidden overview entry' ? index : label === 'a dynamic glossary index' ? component : config;
	return !source.includes(text);
});

if (missing.length) {
	console.error(`Glossary navigation contract failed: ${missing.map(([label]) => label).join(', ')}`);
	process.exit(1);
}

console.log('Glossary navigation contract passed.');
