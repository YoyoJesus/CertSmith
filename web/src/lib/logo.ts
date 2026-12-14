export const MAX_LOGO_BYTES = 2 * 1024 * 1024;

export type LogoKind = 'png' | 'jpg';

export interface Logo {
	kind: LogoKind;
	bytes: Uint8Array;
	/** Fixed path the compiler serves the bytes at. The uploaded file name never reaches Typst. */
	path: string;
}

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG_SIGNATURE = [0xff, 0xd8, 0xff];

function startsWith(bytes: Uint8Array, signature: number[]): boolean {
	return signature.every((byte, index) => bytes[index] === byte);
}

/** Accepts PNG or JPEG bytes by their signature, whatever the file name or reported type says. */
export function readLogo(bytes: Uint8Array): Logo | { error: string } {
	if (bytes.length === 0) return { error: 'The logo file is empty.' };
	if (bytes.length > MAX_LOGO_BYTES) return { error: 'The logo must be 2 MB or smaller.' };
	const kind: LogoKind | null = startsWith(bytes, PNG_SIGNATURE)
		? 'png'
		: startsWith(bytes, JPEG_SIGNATURE)
			? 'jpg'
			: null;
	if (!kind) return { error: 'The logo must be a PNG or JPEG image.' };
	return { kind, bytes, path: `/logo.${kind}` };
}
