import type { TypstSnippet } from '@myriaddreamin/typst.ts/dist/esm/contrib/snippet.mjs';
import { downloadBlob } from './browser-download';
import { fontAssets, fontFilesFor } from './fonts';
import type { Logo } from './logo';

export interface PreviewPage {
	pageOffset: number;
	width: number;
	height: number;
}

export interface CompiledPreview {
	svg: string;
	pages: PreviewPage[];
}

function pageInfoFromSvg(svg: string): PreviewPage[] {
	const pages = [...svg.matchAll(/<g\b[^>]*\bclass="[^"]*\btypst-page\b[^"]*"[^>]*>/g)].map(([tag], pageOffset) => {
		const width = Number(tag.match(/\bdata-page-width="([^"]+)"/)?.[1]);
		const height = Number(tag.match(/\bdata-page-height="([^"]+)"/)?.[1]);
		if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) {
			throw new Error('Preview page is missing valid dimensions');
		}
		return { pageOffset, width, height };
	});
	if (pages.length === 0) throw new Error('Preview contains no pages');
	return pages;
}

interface Compiler {
	typst: TypstSnippet;
	/** Fonts a compilation asked for before they were downloaded. Its output is incomplete if there are any. */
	missingFonts: Set<string>;
}

// Typst fonts are fixed when a compiler is built, so each font set gets its own compiler. Compilers know
// every font's coverage up front, but font files are downloaded only once a document needs them.
const compilers = new Map<string, Promise<Compiler>>();
const fontData = new Map<string, Uint8Array>();
let documentFontFiles: string[] = [];
let documentLogo: Logo | null = null;

type WasmGlue = { default: (options: { module_or_path: Promise<Response> }) => Promise<unknown> };

/** Downloads and initializes a WASM module once. A failed attempt can be retried. */
function wasmLoader(url: string, importGlue: () => Promise<WasmGlue>): () => Promise<unknown> {
	let pending: Promise<unknown> | undefined;
	return () => {
		pending ??= (async () => {
			const module_or_path = fetch(url);
			const [glue] = await Promise.all([importGlue(), module_or_path]);
			return glue.default({ module_or_path });
		})().catch((error) => {
			pending = undefined;
			throw error;
		});
		return pending;
	};
}

// typst.ts reuses a WASM module that is already initialized, so every compiler shares one download.
const loadCompilerWasm = wasmLoader(
	'/typst_ts_web_compiler_bg.wasm',
	() => import('@myriaddreamin/typst-ts-web-compiler'),
);
const loadRendererWasm = wasmLoader('/typst_ts_renderer_bg.wasm', () => import('@myriaddreamin/typst-ts-renderer'));

async function downloadFont(file: string): Promise<void> {
	const response = await fetch(file);
	if (!response.ok) throw new Error(`Font ${file} could not be downloaded`);
	fontData.set(file, new Uint8Array(await response.arrayBuffer()));
}

function compilerFor(files: string[]): Promise<Compiler> {
	const key = files.join('\n');
	const existing = compilers.get(key);
	if (existing) return existing;

	// Keep the default compiler warm, but drop compilers for fonts the template no longer uses.
	for (const other of compilers.keys()) {
		if (other !== '') compilers.delete(other);
	}

	const compiler = (async () => {
		const [{ TypstSnippet }, { loadFonts, _resolveAssets }, { default: fontInfo }] = await Promise.all([
			import('@myriaddreamin/typst.ts/dist/esm/contrib/snippet.mjs'),
			import('@myriaddreamin/typst.ts/dist/esm/options.init.mjs'),
			import('./font-info.json'),
			loadCompilerWasm(),
		]);
		const missingFonts = new Set<string>();
		const fonts = [...files, ..._resolveAssets(fontAssets)].map((file) => ({
			...fontInfo[file as keyof typeof fontInfo],
			blob: () => {
				const bytes = fontData.get(file);
				if (!bytes) missingFonts.add(file);
				return bytes ?? new Uint8Array();
			},
		}));
		const typst = new TypstSnippet();
		typst.setCompilerInitOptions({ beforeBuild: [loadFonts(fonts, { assets: false })] });
		await typst.getCompiler();
		return { typst, missingFonts };
	})();
	compilers.set(key, compiler);
	compiler.catch(() => compilers.delete(key));
	return compiler;
}

/** Sets the font families the next compilations must be able to render. */
export function setDocumentFonts(families: string[]): void {
	documentFontFiles = fontFilesFor(families);
}

/** Sets the logo the next compilations can read at `logo.path`, or clears it. */
export function setDocumentLogo(logo: Logo | null): void {
	documentLogo = logo;
}

/** Runs a compilation, downloading the fonts it turns out to need and repeating it until none are missing. */
async function compile(
	run: (typst: TypstSnippet) => Promise<Uint8Array | undefined>,
): Promise<{ typst: TypstSnippet; output: Uint8Array | undefined }> {
	const files = documentFontFiles;
	const logo = documentLogo;
	for (;;) {
		const pending = compilerFor(files);
		const { typst, missingFonts } = await pending;
		await typst.resetShadow();
		// The uploaded bytes are mapped at the logo's fixed path, so Typst never sees the original file name.
		if (logo) await typst.mapShadow(logo.path, logo.bytes);
		const [outcome] = await Promise.allSettled([run(typst)]);
		if (missingFonts.size === 0) {
			if (outcome.status === 'rejected') throw outcome.reason;
			return { typst, output: outcome.value };
		}
		// Typst remembers that a font was unavailable, so a compiler that missed one is replaced.
		const key = files.join('\n');
		if (compilers.get(key) === pending) compilers.delete(key);
		await Promise.all([...missingFonts].filter((file) => !fontData.has(file)).map(downloadFont));
	}
}

export async function initCompiler(): Promise<void> {
	await Promise.all([compilerFor([]), loadRendererWasm()]);
}

export async function compileToPdf(typstCode: string): Promise<Uint8Array> {
	try {
		const { output: pdfData } = await compile((typst) => typst.pdf({ mainContent: typstCode }));
		if (!pdfData) throw new Error('PDF compilation returned no data');
		return pdfData;
	} catch (err) {
		const message = err instanceof Error ? err.message : String(err);
		throw new Error(message);
	}
}

export async function compileToPreview(typstCode: string): Promise<CompiledPreview> {
	try {
		const { typst, output: vectorData } = await compile((typst) => typst.vector({ mainContent: typstCode }));
		if (!vectorData) throw new Error('Preview compilation returned no data');

		await loadRendererWasm();
		const renderer = await typst.getRenderer();
		return await renderer.runWithSession({ format: 'vector', artifactContent: vectorData }, async (session) => {
			const svg = await session.renderSvg({});
			// The SVG carries each page's dimensions. retrievePagesInfo() creates temporary WASM
			// PageInfo handles that its wrapper does not free before the render session ends.
			return { svg, pages: pageInfoFromSvg(svg) };
		});
	} catch (err) {
		const message = err instanceof Error ? err.message : String(err);
		throw new Error(message);
	}
}

export function downloadPdf(pdfData: Uint8Array, filename: string = 'certificate.pdf'): void {
	const blob = new Blob([new Uint8Array(pdfData)], { type: 'application/pdf' });
	downloadBlob(blob, filename);
}
