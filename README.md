# pdf-blank-page-audit

Zero-dependency MIT-licensed Node.js CLI to audit PDF page objects for empty or unreferenced `/Contents` streams, check multi-revision `%%EOF` orphan bloat, and validate page-deletion range specs (such as `2, 4, 6-8`).

## What It Checks

- Counts `/Type /Page` dictionaries and detects pages missing `/Contents` references (structural blank pages).
- Counts `%%EOF` revision markers to warn when incremental saves keep deleted pages hidden inside historical PDF objects.
- Validates `--delete` page-range expressions so scripts never drop all pages or pass out-of-bounds indices.

## Usage

```bash
node pdf-blank-page-audit/cli.mjs packet.pdf
node pdf-blank-page-audit/cli.mjs packet.pdf --delete "2, 4, 6" --json
```

## Browser-Local Visual PDF Page Deleter & Blank-Scan Auto-Detector (0 KB Uploaded)

Visually delete PDF pages with automatic edge-aware blank-scan detection, 64-bit perceptual duplicate-page detection, and orphan-free single-revision `1 %%EOF` PDF rebuilding inside local browser RAM at [PDFFields Delete PDF Pages](https://www.pdffields.com/remove-blank-pages-from-pdf).

## License

MIT
