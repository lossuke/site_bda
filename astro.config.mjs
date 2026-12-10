// @ts-check

import fs from 'node:fs';
import path from 'node:path';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { defineConfig, fontProviders } from 'astro/config';

const parisDayFormatter = new Intl.DateTimeFormat('fr-FR', {
	timeZone: 'Europe/Paris',
	year: 'numeric',
	month: '2-digit',
	day: '2-digit',
});

/** @param {Date} date */
function parisDay(date) {
	const parts = Object.fromEntries(
		parisDayFormatter.formatToParts(date).map(({ type, value }) => [type, value]),
	);
	return `${parts.year}-${parts.month}-${parts.day}`;
}

/** Collect slugs of blog posts with a future pubDate so they are excluded from the sitemap. */
function getUnlistedBlogSlugs() {
	const blogDir = path.resolve('./src/content/blog');
	const today = parisDay(new Date());
	const unlisted = new Set();

	if (!fs.existsSync(blogDir)) return unlisted;

	for (const entry of fs.readdirSync(blogDir)) {
		if (!/\.(md|mdx)$/i.test(entry)) continue;
		const content = fs.readFileSync(path.join(blogDir, entry), 'utf-8');
		const fmMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
		if (!fmMatch) continue;
		const pubMatch = fmMatch[1].match(/^pubDate:\s*['"]?([^'"\r\n]+)['"]?/m);
		if (!pubMatch) continue;
		const pubDate = new Date(pubMatch[1].trim());
		if (!Number.isNaN(pubDate.valueOf()) && parisDay(pubDate) > today) {
			const slug = entry.replace(/\.(md|mdx)$/i, '').toLowerCase();
			unlisted.add(slug);
		}
	}
	return unlisted;
}

const unlistedBlogSlugs = getUnlistedBlogSlugs();

// https://astro.build/config
export default defineConfig({
	site: 'https://bda-telecom-paris.fr',
	integrations: [
		mdx(),
		sitemap({
			filter: (page) => {
				const { pathname } = new URL(page);
				// Exclude duplicate / legacy routes
				if (pathname === '/Contact/' || pathname.startsWith('/exposition/')) {
					return false;
				}
				// Exclude unlisted (future-dated) blog posts and internal tutorials
				const blogMatch = pathname.match(/^\/blog\/([^/]+)\/$/);
				if (blogMatch && unlistedBlogSlugs.has(blogMatch[1].toLowerCase())) {
					return false;
				}
				return true;
			},
		}),
	],
	image: {
		layout: 'constrained',
		responsiveStyles: true,
	},
	server: {
		allowedHosts: ['bda.rezel.net'],
	},
	fonts: [
		{
			provider: fontProviders.local(),
			name: 'Rosario',
			cssVariable: '--font-rosario',
			fallbacks: ['system-ui', '-apple-system', 'sans-serif'],
			options: {
				variants: [
					{
						src: ['./src/assets/fonts/Rosario.ttf'],
						weight: '400 700',
						style: 'normal',
						display: 'swap',
					},
				],
			},
		},
	],
});
