import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const sourceDirectory = resolve('starter-projects/first-local-model');
const outputPath = resolve('public/downloads/first-local-model.zip');
const archiveRoot = 'first-local-model/';
const sourceNames = ['pyproject.toml', 'uv.lock', 'run_model.py'];
const checkOnly = process.argv.includes('--check');

const crcTable = Array.from({ length: 256 }, (_, index) => {
	let value = index;
	for (let bit = 0; bit < 8; bit += 1) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
	return value >>> 0;
});

function crc32(content) {
	let crc = 0xffffffff;
	for (const byte of content) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
	return (crc ^ 0xffffffff) >>> 0;
}

function localHeader(name, content) {
	const filename = Buffer.from(name);
	const header = Buffer.alloc(30);
	header.writeUInt32LE(0x04034b50, 0);
	header.writeUInt16LE(20, 4);
	header.writeUInt16LE(0, 6);
	header.writeUInt16LE(0, 8);
	header.writeUInt16LE(0, 10);
	header.writeUInt16LE(0x21, 12);
	header.writeUInt32LE(crc32(content), 14);
	header.writeUInt32LE(content.length, 18);
	header.writeUInt32LE(content.length, 22);
	header.writeUInt16LE(filename.length, 26);
	header.writeUInt16LE(0, 28);
	return Buffer.concat([header, filename, content]);
}

function centralHeader(name, content, offset) {
	const filename = Buffer.from(name);
	const header = Buffer.alloc(46);
	header.writeUInt32LE(0x02014b50, 0);
	header.writeUInt16LE(20, 4);
	header.writeUInt16LE(20, 6);
	header.writeUInt16LE(0, 8);
	header.writeUInt16LE(0, 10);
	header.writeUInt16LE(0, 12);
	header.writeUInt16LE(0x21, 14);
	header.writeUInt32LE(crc32(content), 16);
	header.writeUInt32LE(content.length, 20);
	header.writeUInt32LE(content.length, 24);
	header.writeUInt16LE(filename.length, 28);
	header.writeUInt16LE(0, 30);
	header.writeUInt16LE(0, 32);
	header.writeUInt16LE(0, 34);
	header.writeUInt16LE(0, 36);
	header.writeUInt32LE(0, 38);
	header.writeUInt32LE(offset, 42);
	return Buffer.concat([header, filename]);
}

function buildArchive() {
	const files = sourceNames.map((name) => ({
		name: `${archiveRoot}${name}`,
		content: readFileSync(resolve(sourceDirectory, name)),
	}));
	const localParts = [];
	const centralParts = [];
	let offset = 0;
	for (const file of files) {
		const local = localHeader(file.name, file.content);
		localParts.push(local);
		centralParts.push(centralHeader(file.name, file.content, offset));
		offset += local.length;
	}
	const central = Buffer.concat(centralParts);
	const end = Buffer.alloc(22);
	end.writeUInt32LE(0x06054b50, 0);
	end.writeUInt16LE(files.length, 8);
	end.writeUInt16LE(files.length, 10);
	end.writeUInt32LE(central.length, 12);
	end.writeUInt32LE(offset, 16);
	return Buffer.concat([...localParts, central, end]);
}

const expected = buildArchive();
if (checkOnly) {
	let actual;
	try {
		actual = readFileSync(outputPath);
	} catch {
		console.error('First-local-model starter archive is missing. Run npm run build:first-local-model-starter.');
		process.exit(1);
	}
	if (!actual.equals(expected)) {
		console.error('First-local-model starter archive has drifted from its source files. Run npm run build:first-local-model-starter.');
		process.exit(1);
	}
	console.log('First-local-model starter archive matches its source files.');
} else {
	mkdirSync(resolve('public/downloads'), { recursive: true });
	writeFileSync(outputPath, expected);
	console.log(`Wrote ${outputPath}`);
}
