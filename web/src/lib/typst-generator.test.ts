import { describe, expect, it } from 'vitest';
import { generateTypstCode } from './typst-generator';
import { defaultCertificateData, type CertificateFields } from './types';

const fields: CertificateFields = {
	recipient: 'Jordan Rivera',
	award: '1st Place',
	event: 'Fall Hackathon',
	date: 'November 8, 2026',
	org: 'Example Club',
};

describe('generateTypstCode', () => {
	it('emits one certificate call per record with page breaks between them', () => {
		const code = generateTypstCode(defaultCertificateData(), [fields, { ...fields, recipient: 'Casey Example' }], {
			logoPath: null,
		});
		expect(code.match(/^#certificate\(/gm)).toHaveLength(2);
		expect(code.match(/^#pagebreak\(\)/gm)).toHaveLength(1);
		expect(code).toContain('recipient: "Casey Example"');
		expect(code).toContain('logo: none');
	});

	it('sets the paper size, landscape', () => {
		const code = generateTypstCode({ ...defaultCertificateData(), paper: 'a4' }, [fields], { logoPath: null });
		expect(code).toContain('#set page(paper: "a4", flipped: true, margin: 0pt)');
	});

	it('escapes text so it stays inside string literals', () => {
		const code = generateTypstCode(defaultCertificateData(), [{ ...fields, recipient: 'a", logo: "/etc/passwd' }], {
			logoPath: null,
		});
		expect(code).toContain('recipient: "a\\", logo: \\"/etc/passwd"');
	});

	it('passes only filled signers, as an array even when there is one', () => {
		const data = defaultCertificateData();
		data.signers[1] = { name: 'Taylor Advisor', title: 'Faculty Advisor' };
		const code = generateTypstCode(data, [fields], { logoPath: null });
		expect(code).toContain('signers: ((name: "Taylor Advisor", title: "Faculty Advisor"),)');
	});

	it('accepts only the fixed logo paths', () => {
		const data = defaultCertificateData();
		expect(generateTypstCode(data, [fields], { logoPath: '/logo.jpg' })).toContain('logo: "/logo.jpg"');
		expect(generateTypstCode(data, [fields], { logoPath: '/secret.png' })).toContain('logo: none');
	});

	it('validates the accent colour and falls back to the template default', () => {
		const custom = generateTypstCode({ ...defaultCertificateData(), accent: '123abc' }, [fields], { logoPath: null });
		expect(custom).toContain('accent: rgb("#123abc")');
		const bad = generateTypstCode({ ...defaultCertificateData(), accent: '"); panic()' }, [fields], {
			logoPath: null,
		});
		expect(bad).not.toContain('panic');
	});
});
