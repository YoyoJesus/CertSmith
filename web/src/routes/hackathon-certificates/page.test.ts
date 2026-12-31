import { readFileSync } from 'node:fs';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { buildRecords, guessMapping, parseCsv } from '$lib/csv';
import { SITE_URL } from '$lib/site';
import { placeholderFields } from '$lib/types';
import HomePage from '../+page.svelte';
import exampleCsv from '../../../static/hackathon-certificates.csv?raw';
import Page from './+page.svelte';

const path = '/hackathon-certificates';

describe('hackathon certificates page', () => {
	it('has its own canonical and one h1, and is in the sitemap and linked from the home page', () => {
		const { head, body } = render(Page);
		expect(head).toContain(`<link rel="canonical" href="${SITE_URL}${path}"`);
		expect(body.match(/<h1/g)).toHaveLength(1);
		expect(readFileSync('static/sitemap.xml', 'utf8')).toContain(`<loc>${SITE_URL}${path}</loc>`);
		expect(render(HomePage).body).toContain(`href="${path}"`);
	});

	it('offers an example file that works the way the page says', () => {
		expect(render(Page).body).toContain('href="/hackathon-certificates.csv" download');
		const table = parseCsv(exampleCsv);
		const mapping = guessMapping(table.headers);
		expect(mapping).toEqual({ recipient: 'Name', award: 'Award', org: 'Organization' });

		const { records, errors, warnings } = buildRecords(table, mapping, { ...placeholderFields, recipient: '' });
		expect(errors).toEqual([]);
		expect(warnings[0]).toContain('Rows 5 and 6');
		expect(records.map(({ award, org }) => [award, org])).toEqual([
			['1st Place', 'Example Club'],
			['1st Place', 'Example Club'],
			['Best Hardware Hack', 'Example Sponsor'],
			['Certificate of Participation', 'Example Club'],
			['Certificate of Participation', 'Example Club'],
		]);
	});
});
