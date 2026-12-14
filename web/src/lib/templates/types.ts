import type { TemplateId } from '../types';

/**
 * A certificate layout. `source` is Typst code that defines exactly one function:
 *
 *   #let certificate(recipient: "", award: "", event: "", date: "", org: "",
 *                    signers: (), logo: none, accent: rgb("...")) = { ... }
 *
 * - Every text argument is a Typst string. Values are already escaped and may be empty, so the layout must
 *   hold up when any of them is blank or very long (up to 200 characters).
 * - `signers` is an array of 0 to 2 dictionaries `(name: "...", title: "...")`.
 * - `logo` is `none` or a path string for `image()`.
 * - The generator sets `#set page(paper: ..., flipped: true, margin: 0pt)` (US Letter or A4, landscape) and
 *   calls the function once per certificate, with `#pagebreak()` between calls. One call must fill exactly one
 *   page at either paper size, so use relative sizes rather than fixed page dimensions.
 */
export interface CertificateTemplate {
	id: TemplateId;
	label: string;
	description: string;
	/** Hex colour without `#`, used when the person has not picked an accent. */
	defaultAccent: string;
	/** Font families from FONT_OPTIONS in fonts.ts that the source uses. */
	fonts: string[];
	source: string;
}
