#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';

export function parseDeleteRange(spec, totalPages) {
	if (!Number.isInteger(totalPages) || totalPages < 1) throw new Error('Total page count must be >= 1.');
	const cleaned = String(spec || '').trim();
	if (!cleaned) return [];
	const tokens = cleaned.split(/[,\s;]+/).filter(Boolean);
	if (tokens.length > 400) throw new Error('Too many range tokens (max 400).');
	const out = new Set();
	for (const tok of tokens) {
		const m = /^(\d+)(?:-(\d+))?$/.exec(tok);
		if (!m) throw new Error(`Invalid page token: "${tok}"`);
		const a = Number(m[1]);
		const b = m[2] ? Number(m[2]) : a;
		if (a < 1 || b > totalPages || a > b) {
			throw new Error(`Page range "${tok}" is out of bounds for ${totalPages} pages.`);
		}
		for (let p = a; p <= b; p++) out.add(p);
	}
	if (out.size >= totalPages) throw new Error('Cannot delete every page; at least 1 page must remain.');
	return [...out].sort((x, y) => x - y);
}

export function auditPdfPages(pdfBytes, fileName = 'document.pdf', deleteSpec = '') {
	const bytes = pdfBytes instanceof Uint8Array ? pdfBytes : new Uint8Array(pdfBytes);
	const raw = new TextDecoder('latin1').decode(bytes);
	if (!raw.includes('%PDF-')) throw new Error('File does not contain a %PDF- header.');

	const eofCount = (raw.match(/%%EOF/g) || []).length;
	const pageMatches = [...raw.matchAll(/<<[\s\S]{0,1200}?\/Type\s*\/Page\b(?![s\w])[\s\S]{0,1200}?>>/g)];
	const structuralBlankPages = [];
	for (let i = 0; i < pageMatches.length; i++) {
		const dict = pageMatches[i][0];
		if (!/\/Contents\b/.test(dict)) structuralBlankPages.push(i + 1);
	}
	const pageCount = Math.max(pageMatches.length, 0);
	const plannedDeletes = deleteSpec && pageCount > 0 ? parseDeleteRange(deleteSpec, pageCount) : [];

	return {
		file: basename(fileName),
		bytes: bytes.length,
		pageCount,
		eofRevisions: eofCount,
		hasOrphanRevisionRisk: eofCount > 1,
		structuralBlankPages,
		plannedDeletes,
		keptPagesAfterDelete: pageCount - plannedDeletes.length
	};
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
	const args = process.argv.slice(2);
	const filePath = args.find((a) => !a.startsWith('-'));
	const asJson = args.includes('--json');
	const delIdx = args.indexOf('--delete');
	const delSpec = delIdx !== -1 ? args[delIdx + 1] || '' : '';
	if (!filePath) {
		console.error('Usage: node pdf-blank-page-audit/cli.mjs <file.pdf> [--delete "2,4,6-8"] [--json]');
		process.exit(1);
	}
	try {
		const rep = auditPdfPages(readFileSync(filePath), filePath, delSpec);
		if (asJson) console.log(JSON.stringify(rep, null, 2));
		else {
			console.log(`${rep.file} (${rep.bytes} B, ${rep.pageCount} pages, ${rep.eofRevisions} %%EOF)`);
			console.log(`Structural blank pages: ${rep.structuralBlankPages.length ? rep.structuralBlankPages.join(', ') : 'none'}`);
			if (rep.plannedDeletes.length) {
				console.log(`Planned deletes: ${rep.plannedDeletes.join(', ')} -> ${rep.keptPagesAfterDelete} kept`);
			}
		}
	} catch (err) {
		console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
		process.exit(1);
	}
}
