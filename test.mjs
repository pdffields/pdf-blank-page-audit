import assert from 'node:assert/strict';
import { auditPdfPages, parseDeleteRange } from './cli.mjs';

const sample = new TextEncoder().encode(
	'%PDF-1.7\n' +
	'1 0 obj << /Type /Page /MediaBox [0 0 612 792] /Contents 5 0 R >> endobj\n' +
	'2 0 obj << /Type /Page /MediaBox [0 0 612 792] >> endobj\n' +
	'3 0 obj << /Type /Page /MediaBox [0 0 612 792] /Contents 6 0 R >> endobj\n' +
	'%%EOF\n%%EOF'
);
const rep = auditPdfPages(sample, 'scan.pdf', '2');
assert.equal(rep.pageCount, 3);
assert.deepEqual(rep.structuralBlankPages, [2]);
assert.equal(rep.hasOrphanRevisionRisk, true);
assert.deepEqual(rep.plannedDeletes, [2]);
assert.equal(rep.keptPagesAfterDelete, 2);

assert.deepEqual(parseDeleteRange('2, 4-5', 6), [2, 4, 5]);
assert.throws(() => parseDeleteRange('1-3', 3), /at least 1 page/i);
assert.throws(() => auditPdfPages(new Uint8Array([0, 1, 2]), 'bad.pdf'), /%PDF-/);
console.log('ALL 3 TESTS PASSED: pdf-blank-page-audit');
