import { readFileSync } from 'node:fs';
import { _resolveAssets } from '@myriaddreamin/typst.ts/dist/esm/options.init.mjs';
import init, { TypstFontResolverBuilder } from '@myriaddreamin/typst-ts-web-compiler';
import { expect, it } from 'vitest';
import { FONT_OPTIONS, fontAssets, fontFilesFor } from './fonts';

const COMPILER_WASM = 'node_modules/@myriaddreamin/typst-ts-web-compiler/pkg/typst_ts_web_compiler_bg.wasm';

// Typst picks fonts from this metadata before their files are downloaded, so it must match the files.
// After changing a font or updating typst.ts, regenerate it with `npx vitest run font-info -u`.
it('describes every font the app serves', async () => {
	await init({ module_or_path: readFileSync(COMPILER_WASM) });
	const builder = new TypstFontResolverBuilder();
	const files = [..._resolveAssets(fontAssets), ...fontFilesFor(FONT_OPTIONS.map((option) => option.family))];
	const info = Object.fromEntries(
		files.map((file) => [file, builder.get_font_info(new Uint8Array(readFileSync(`static${file}`)))]),
	);
	await expect(`${JSON.stringify(info)}\n`).toMatchFileSnapshot('./font-info.json');
});
