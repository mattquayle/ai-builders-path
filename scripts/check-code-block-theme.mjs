import { readFileSync } from 'node:fs';

const stylesheetPath = 'src/styles/guided-welcome.css';
const stylesheet = readFileSync(stylesheetPath, 'utf8');

const requiredFragments = [
	'.sl-markdown-content .expressive-code .frame {',
	'--code-background: #0d1712;',
	'--ec-codeBg: #0d1712;',
	'--ec-codeFg: #e8f1ea;',
	'--ec-frm-edBg: #0d1712;',
	"html:root .sl-markdown-content .expressive-code .frame .ec-line :where(span[style^='--']:not([class])) {",
	'color: var(--0, inherit);',
];

const missing = requiredFragments.filter((fragment) => !stylesheet.includes(fragment));

if (missing.length) {
	console.error('Code-block theme contract failed.');
	for (const fragment of missing) console.error(`Missing ${fragment}`);
	process.exit(1);
}

console.log('Code-block theme contract passed.');
