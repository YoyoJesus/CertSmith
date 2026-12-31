// Compiles every template at both paper sizes with the real Typst WASM compiler, including hostile and empty
// input. Fonts come from `static/`, so the test runs offline.
import { readdirSync, readFileSync } from 'node:fs';
import { loadFonts } from '@myriaddreamin/typst.ts';
import { TypstSnippet } from '@myriaddreamin/typst.ts/dist/esm/contrib/snippet.mjs';
import { beforeAll, describe, expect, it } from 'vitest';
import { templates } from './templates';
import { generateTypstCode } from './typst-generator';
import { defaultCertificateData, paperSizes, type CertificateFields, type Signer } from './types';

const COMPILER_WASM = 'node_modules/@myriaddreamin/typst-ts-web-compiler/pkg/typst_ts_web_compiler_bg.wasm';
const RENDERER_WASM = 'node_modules/@myriaddreamin/typst-ts-renderer/pkg/typst_ts_renderer_bg.wasm';
const PNG_1X1 = Uint8Array.from(
	atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='),
	(ch) => ch.charCodeAt(0),
);

const filled: CertificateFields = {
	recipient: 'Jordan Rivera',
	award: '1st Place',
	event: 'Fall Hackathon',
	date: 'November 8, 2026',
	org: 'Example Club',
};
const hostile: CertificateFields = {
	recipient: 'Jane *Star* _under_ <tag> // not a comment ] [ #let x = 1 $math$ @ref \\ "quote"',
	award: '"); #panic("injected") //',
	event: 'a].at(99, default: panic(1+1))[',
	date: '/* open comment',
	org: '`raw` ~ \n #image("/etc/passwd")',
};
const empty: CertificateFields = { recipient: '', award: '', event: '', date: '', org: '' };
const long: CertificateFields = {
	recipient: 'N'.repeat(200),
	award: 'Award '.repeat(33),
	event: 'Event '.repeat(33),
	date: 'Date '.repeat(40),
	org: 'Org '.repeat(50),
};
const signerSets: Record<string, [Signer, Signer]> = {
	none: [
		{ name: '', title: '' },
		{ name: '', title: '' },
	],
	one: [
		{ name: 'Sam Organizer', title: 'President' },
		{ name: '', title: '' },
	],
	two: [
		{ name: 'Sam Organizer', title: '"]#panic()' },
		{ name: 'Taylor Advisor', title: 'Faculty Advisor' },
	],
};

const fonts = readdirSync('static/fonts')
	.filter((file) => /^(LibertinusSerif|lato)-/.test(file))
	.map((file) => new Uint8Array(readFileSync(`static/fonts/${file}`)));

/** Returns the text runs whose glyph outlines cross the top or bottom of a clip area around them. */
function cutOffText(svg: string): string[] {
	const glyphs = new Map(
		[...svg.matchAll(/<path id="([^"]+)" class="outline_glyph" d="([^"]*)"/g)].map(([, id, d]) => {
			const ys = (d.match(/-?[\d.]+/g) ?? []).filter((_, i) => i % 2 === 1).map(Number);
			return [id, ys];
		}),
	);
	const cut: string[] = [];
	const groups = [{ y: 0, top: -Infinity, bottom: Infinity, scale: 0, ink: [] as number[] }];
	for (const [tag, text] of svg.matchAll(
		/<\/?g\b[^>]*>|<clipPath[^>]*><path d="[^"]*"|<use [^>]*>|<h5:div[^>]*>([^<]*)/g,
	)) {
		const group = groups[groups.length - 1];
		if (tag === '</g>') {
			groups.pop();
		} else if (tag.startsWith('<g')) {
			const y = group.y + Number(tag.match(/translate\([^,]+,([^)]+)\)/)?.[1] ?? 0);
			const scale = Number(tag.match(/class="typst-text".*scale\(([^,]+),/)?.[1] ?? 0);
			groups.push({ ...group, y, scale, ink: scale ? [] : group.ink });
		} else if (tag.startsWith('<clipPath')) {
			const ys = [...tag.matchAll(/[ML] \S+ (-?[\d.]+)/g)].slice(1).map(([, y]) => group.y + Number(y));
			group.top = Math.max(group.top, Math.min(...ys));
			group.bottom = Math.min(group.bottom, Math.max(...ys));
		} else if (tag.startsWith('<use')) {
			for (const y of glyphs.get(tag.match(/href="#([^"]+)"/)?.[1] ?? '') ?? []) {
				group.ink.push(group.y - y * group.scale);
			}
		} else if (Math.min(...group.ink) < group.top || Math.max(...group.ink) > group.bottom) {
			cut.push(text);
		}
	}
	return cut;
}

let snippet: TypstSnippet;

beforeAll(async () => {
	snippet = new TypstSnippet();
	snippet.setCompilerInitOptions({
		getModule: () => readFileSync(COMPILER_WASM).buffer,
		beforeBuild: [loadFonts(fonts, { assets: false })],
	});
	snippet.setRendererInitOptions({ getModule: () => readFileSync(RENDERER_WASM).buffer });
	await snippet.mapShadow('/logo.png', PNG_1X1);
}, 120000);

describe.each(templates.map((template) => template.id))('%s template', (template) => {
	it.each(paperSizes)('compiles on %s with every input to one page each', { timeout: 120000 }, async (paper) => {
		for (const [signers, set] of Object.entries(signerSets)) {
			const inputs = [filled, hostile, empty, long];
			const data = { ...defaultCertificateData(), template, paper, signers: set };
			for (const logoPath of ['/logo.png', null]) {
				const code = generateTypstCode(data, inputs, { logoPath });
				const svg = await snippet.svg({ mainContent: code });
				const pages = svg.match(/class="typst-page/g)?.length ?? 0;
				expect(pages, `${signers} signers, logo ${logoPath}`).toBe(inputs.length);
			}
		}
	});

	it.each(paperSizes)('keeps accents and descenders whole on %s', { timeout: 120000 }, async (paper) => {
		const fields = { recipient: '�gy', award: '�q', event: '�gypt', date: '�y', org: '�q' };
		const signerSets: [Signer, Signer][] = [
			[
				{ name: '�quipe Quigley', title: '�q Faculty' },
				{ name: 'Peggy', title: '' },
			],
			[
				{ name: 'Peggy', title: '' },
				{ name: '', title: '' },
			],
		];
		for (const signers of signerSets) {
			const data = { ...defaultCertificateData(), template, paper, signers };
			const svg = await snippet.svg({ mainContent: generateTypstCode(data, [fields], { logoPath: null }) });
			expect(svg).toContain('Peggy</h5:div>');
			expect(cutOffText(svg)).toEqual([]);
		}
	});
});
