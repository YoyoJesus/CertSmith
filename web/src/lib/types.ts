export const templateIds = ['classic', 'modern', 'ribbon'] as const;
export type TemplateId = (typeof templateIds)[number];

export const paperSizes = ['us-letter', 'a4'] as const;
export type PaperSize = (typeof paperSizes)[number];

export const paperLabels: Record<PaperSize, string> = {
	'us-letter': 'US Letter',
	a4: 'A4',
};

export interface Signer {
	name: string;
	title: string;
}

/** The fields that can change from one certificate to the next, so a CSV column can supply them. */
export interface CertificateFields {
	recipient: string;
	award: string;
	event: string;
	date: string;
	org: string;
}

export const certificateFieldKeys = [
	'recipient',
	'award',
	'event',
	'date',
	'org',
] as const satisfies readonly (keyof CertificateFields)[];
export type CertificateFieldKey = (typeof certificateFieldKeys)[number];

export const certificateFieldLabels: Record<CertificateFieldKey, string> = {
	recipient: 'Recipient name',
	award: 'Award or title',
	event: 'Event name',
	date: 'Date',
	org: 'Issuing organization',
};

export interface CertificateData extends CertificateFields {
	signers: [Signer, Signer];
	template: TemplateId;
	paper: PaperSize;
	/** Hex colour without `#`, or empty for the template's own accent. */
	accent: string;
}

export type CertificateMode = 'single' | 'bulk';

export const MAX_FIELD_LENGTH = 200;

export function defaultCertificateData(): CertificateData {
	return {
		recipient: '',
		award: '',
		event: '',
		date: '',
		org: '',
		signers: [
			{ name: '', title: '' },
			{ name: '', title: '' },
		],
		template: 'classic',
		paper: 'us-letter',
		accent: '',
	};
}

/** Example values shown as input placeholders. */
export const placeholderFields: CertificateFields = {
	recipient: 'Alex Example',
	award: 'Certificate of Participation',
	event: 'Fall Hackathon',
	date: 'November 8, 2026',
	org: 'Example Club',
};

function text(value: unknown): string {
	return typeof value === 'string' ? value.slice(0, MAX_FIELD_LENGTH) : '';
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
	return allowed.includes(value as T) ? (value as T) : fallback;
}

/** Rebuilds certificate data from untrusted JSON, such as a value read back from localStorage. */
export function sanitizeCertificateData(value: unknown): CertificateData {
	const base = defaultCertificateData();
	if (typeof value !== 'object' || value === null) return base;
	const raw = value as Record<string, unknown>;
	const rawSigners = Array.isArray(raw.signers) ? raw.signers : [];
	const signer = (index: number): Signer => {
		const entry = rawSigners[index];
		if (typeof entry !== 'object' || entry === null) return { name: '', title: '' };
		const fields = entry as Record<string, unknown>;
		return { name: text(fields.name), title: text(fields.title) };
	};
	const accent = text(raw.accent).replace(/^#/, '');
	return {
		recipient: text(raw.recipient),
		award: text(raw.award),
		event: text(raw.event),
		date: text(raw.date),
		org: text(raw.org),
		signers: [signer(0), signer(1)],
		template: oneOf(raw.template, templateIds, base.template),
		paper: oneOf(raw.paper, paperSizes, base.paper),
		accent: /^[0-9a-fA-F]{6}$/.test(accent) ? accent.toLowerCase() : '',
	};
}
