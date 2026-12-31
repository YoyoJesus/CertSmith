import { readFileSync } from 'node:fs';
import { render } from 'svelte/server';
import { afterEach, describe, expect, it } from 'vitest';
import { footerStore } from '$lib/footer-store';
import { SITE_URL, TOOLSMITH_URL } from '$lib/site';
import Page from './+page.svelte';

afterEach(() => footerStore.reset());

describe('prerendered home page', () => {
	const { head, body } = render(Page);

	it('has one descriptive h1', () => {
		expect(body.match(/<h1[^>]*>[^<]*/g)?.map((tag) => tag.replace(/<[^>]*>/, ''))).toEqual([
			'Free bulk certificate maker',
		]);
	});

	it('points canonical and social URLs at the live site', () => {
		expect(head).toContain(`<link rel="canonical" href="${SITE_URL}/"`);
		expect(head).toContain(`property="og:url" content="${SITE_URL}/"`);
		expect(head).toContain(`property="og:image" content="${SITE_URL}/og-image.png"`);
		expect(head).toContain(`name="twitter:image" content="${SITE_URL}/og-image.png"`);
	});

	it('has valid WebApplication data', () => {
		const json = /<script type="application\/ld\+json">(.*?)<\/script>/s.exec(head)?.[1] ?? '';
		expect(JSON.parse(json)).toMatchObject({ '@type': 'WebApplication', url: `${SITE_URL}/`, offers: { price: '0' } });
	});

	it('keeps the Toolsmith link when the footer is hidden', () => {
		footerStore.toggle();
		const { body } = render(Page);
		expect(body).not.toContain('<footer');
		expect(body).toContain(`href="${TOOLSMITH_URL}"`);
	});
});

describe('static files', () => {
	it('ships a 1200x630 PNG social image', () => {
		const png = readFileSync('static/og-image.png');
		expect(png.toString('latin1', 1, 4)).toBe('PNG');
		expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
	});

	it('robots.txt and sitemap.xml use the live site', () => {
		expect(readFileSync('static/robots.txt', 'utf8')).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`);
		expect(readFileSync('static/sitemap.xml', 'utf8')).toContain(`<loc>${SITE_URL}/</loc>`);
	});
});
