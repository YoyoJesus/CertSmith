import { afterAll, beforeEach, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
	const session = {
		renderSvg: vi
			.fn()
			.mockResolvedValue(
				'<svg class="typst-doc"><g class="typst-page" data-page-width="595" data-page-height="842"></g><g class="typst-page" data-page-width="612.5" data-page-height="792"></g></svg>',
			),
		retrievePagesInfo: vi.fn(),
	};
	return {
		pdf: vi.fn().mockResolvedValue(new Uint8Array([1])),
		vector: vi.fn().mockResolvedValue(new Uint8Array([2])),
		runWithSession: vi.fn(async (_options, work) => work(session)),
		setCompilerInitOptions: vi.fn(),
		resetShadow: vi.fn().mockResolvedValue(undefined),
		mapShadow: vi.fn().mockResolvedValue(undefined),
		loadFonts: vi.fn((fonts: { blob: () => Uint8Array }[], _options: unknown) => ({ fonts })),
		initCompilerWasm: vi.fn().mockResolvedValue(undefined),
		instances: 0,
		session,
	};
});

vi.mock('@myriaddreamin/typst.ts/dist/esm/options.init.mjs', () => ({
	loadFonts: mocks.loadFonts,
	_resolveAssets: () => ['/fonts/LibertinusSerif-Regular.otf'],
}));
vi.mock('@myriaddreamin/typst-ts-web-compiler', () => ({ default: mocks.initCompilerWasm }));
vi.mock('@myriaddreamin/typst-ts-renderer', () => ({ default: vi.fn().mockResolvedValue(undefined) }));

vi.mock('@myriaddreamin/typst.ts/dist/esm/contrib/snippet.mjs', () => ({
	TypstSnippet: class {
		constructor() {
			mocks.instances++;
		}
		setCompilerInitOptions = mocks.setCompilerInitOptions;
		getCompiler = vi.fn().mockResolvedValue({});
		pdf = mocks.pdf;
		resetShadow = mocks.resetShadow;
		mapShadow = mocks.mapShadow;
		vector = mocks.vector;
		getRenderer = vi.fn().mockResolvedValue({ runWithSession: mocks.runWithSession });
	},
}));

import { compileToPdf, compileToPreview, setDocumentFonts, setDocumentLogo } from './pdf-compiler';

const fetchMock = vi.fn(async (_url: string) => new Response(new Uint8Array([7])));
vi.stubGlobal('fetch', fetchMock);
afterAll(() => vi.unstubAllGlobals());

/** Reads the first font of the newest compiler, as Typst does when a document needs that font. */
function useFirstFont(): Uint8Array {
	return mocks.loadFonts.mock.lastCall![0][0].blob();
}

beforeEach(() => {
	vi.clearAllMocks();
	setDocumentFonts([]);
	setDocumentLogo(null);
});

it('reads each page size from the rendered SVG without creating PageInfo handles', async () => {
	const preview = await compileToPreview('#pagebreak()');

	expect(preview).toEqual({
		svg: '<svg class="typst-doc"><g class="typst-page" data-page-width="595" data-page-height="842"></g><g class="typst-page" data-page-width="612.5" data-page-height="792"></g></svg>',
		pages: [
			{ pageOffset: 0, width: 595, height: 842 },
			{ pageOffset: 1, width: 612.5, height: 792 },
		],
	});
	expect(mocks.vector).toHaveBeenCalledWith({ mainContent: '#pagebreak()' });
	expect(mocks.runWithSession).toHaveBeenCalledWith(
		{ format: 'vector', artifactContent: new Uint8Array([2]) },
		expect.any(Function),
	);
	expect(mocks.session.retrievePagesInfo).not.toHaveBeenCalled();
});

it('does not create PageInfo handles across repeated multi-page previews', async () => {
	for (let i = 0; i < 5; i++) {
		await expect(compileToPreview(`Revision ${i}`)).resolves.toHaveProperty('pages.length', 2);
	}
	expect(mocks.session.retrievePagesInfo).not.toHaveBeenCalled();
});

it.each([
	'<svg class="typst-doc"></svg>',
	'<svg><g class="typst-page" data-page-width="595"></g></svg>',
	'<svg><g class="typst-page" data-page-width="0" data-page-height="842"></g></svg>',
])('rejects preview SVG without valid page metadata', async (svg) => {
	mocks.session.renderSvg.mockResolvedValueOnce(svg);
	await expect(compileToPreview('Hello')).rejects.toThrow(/page|pages/);
	expect(mocks.session.retrievePagesInfo).not.toHaveBeenCalled();
});

it('downloads no fonts when the document needs none', async () => {
	setDocumentFonts(['Lato', 'Libertinus Serif']);
	await compileToPdf('Hi');
	expect(fetchMock.mock.calls.filter(([url]) => url.startsWith('/fonts/'))).toEqual([]);
});

it('builds one compiler for a web font selection and reuses it', async () => {
	setDocumentFonts(['Carlito', 'Libertinus Serif']);
	const before = mocks.instances;
	await compileToPdf('Hi');
	await compileToPreview('Hi');

	expect(mocks.instances).toBe(before + 1);
	expect(mocks.loadFonts).toHaveBeenCalledTimes(1);
	const [fonts, options] = mocks.loadFonts.mock.calls[0];
	expect(options).toEqual({ assets: false });
	expect(fonts).toHaveLength(5);
	expect(fonts[0]).toMatchObject({ info: [{ family: 'Carlito' }] });
	expect(fonts[4]).toMatchObject({ info: [{ family: 'Libertinus Serif' }] });
	expect(mocks.setCompilerInitOptions).toHaveBeenCalledWith({ beforeBuild: [{ fonts }] });
});

it('downloads a font the document needs, then compiles again with it', async () => {
	setDocumentFonts(['Roboto']);
	const seen: number[] = [];
	mocks.pdf.mockImplementation(async () => {
		seen.push(useFirstFont().length);
		return new Uint8Array([seen.length]);
	});
	await expect(compileToPdf('Hi')).resolves.toEqual(new Uint8Array([2]));
	await compileToPdf('Again');
	mocks.pdf.mockReset().mockResolvedValue(new Uint8Array([1]));

	expect(seen).toEqual([0, 1, 1]);
	expect(fetchMock.mock.calls).toEqual([['/fonts/roboto-latin-400-normal.ttf']]);
});

it('reports a font that cannot be downloaded instead of leaving its text out, and can retry', async () => {
	setDocumentFonts(['Open Sans']);
	mocks.pdf.mockImplementation(async () => {
		useFirstFont();
		return new Uint8Array([1]);
	});
	fetchMock.mockResolvedValueOnce(new Response('missing', { status: 404 }));
	await expect(compileToPdf('Hi')).rejects.toThrow(/open-sans.*could not be downloaded/);
	await expect(compileToPdf('Hi')).resolves.toEqual(new Uint8Array([1]));
	mocks.pdf.mockReset().mockResolvedValue(new Uint8Array([1]));
});

it('shares one WASM download between compilers and retries it after a failure', async () => {
	vi.resetModules();
	const fresh = await import('./pdf-compiler');
	mocks.initCompilerWasm.mockRejectedValueOnce(new Error('offline'));
	await expect(fresh.compileToPdf('Hi')).rejects.toThrow('offline');
	await fresh.compileToPdf('Hi');
	fresh.setDocumentFonts(['Lato']);
	await fresh.compileToPdf('Hi');

	expect(mocks.initCompilerWasm).toHaveBeenCalledTimes(2);
	expect(fetchMock).toHaveBeenCalledTimes(2);
});

it('maps the logo at its fixed path before compiling, and clears it when removed', async () => {
	const bytes = new Uint8Array([0x89, 0x50]);
	setDocumentLogo({ kind: 'png', bytes, path: '/logo.png' });
	await compileToPdf('Hi');
	expect(mocks.resetShadow).toHaveBeenCalled();
	expect(mocks.mapShadow).toHaveBeenCalledWith('/logo.png', bytes);

	mocks.mapShadow.mockClear();
	setDocumentLogo(null);
	await compileToPreview('Hi');
	expect(mocks.mapShadow).not.toHaveBeenCalled();
});
