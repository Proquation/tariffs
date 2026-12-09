// Site structure: the single source for the header menus, footer, homepage cards and
// section colours. Paths are relative to the site pages' root; prefix with `root` from
// $lib/site/paths.js when rendering links.

import { UPDATED as MAP_UPDATED } from '$lib/components/maps/exposure/config.js';
import { UPDATED as RANKINGS_UPDATED } from '$lib/components/charts/rankings/config.js';
import { PUBLISHED as SCENARIOS_PUBLISHED } from '$lib/components/maps/scenarios/config.js';
import { UPDATED as US_UPDATED } from '$lib/components/maps/retaliatory/config.js';

export const SITE_NAME = 'Mapping Tariffs';

/** 'September 2026' -> 'Sep 2026' (menu dates use short months) */
const shortMonth = (monthYear) => monthYear.replace(/^([A-Za-z]{3})[a-z]*/, '$1');

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Menu date with the month spelled out, for pages: 'Updated Sep 2026' -> 'Updated September 2026' */
export const longDate = (d) => d?.replace(/\b([A-Z][a-z]{2})\b/, (m) => MONTHS.find((n) => n.startsWith(m)) ?? m);

/** Colour for pages outside any section with its own colour (e.g. the homepage). */
export const DEFAULT_COLOUR = 'var(--brandLightBlue)';

/**
 * @typedef {{ label: string, href: string, date?: string, note?: string, long?: string }} NavLink
 *   long: the link's name where it's shown without its group heading (footer, homepage),
 *     e.g. 'Interactive map: Canada' for the 'Canada' link under 'Interactive map'.
 * @typedef {{ heading?: string, links: NavLink[] }} NavGroup
 * @typedef {{ label: string, href: string, colour: string, match?: string, also?: string[], groups?: NavGroup[] }} NavSection
 *   colour: the section's colour (homepage card border, square beside page titles,
 *     table-of-contents marker), as a CSS value.
 *   match: path prefix for "is this page in the section", when it differs from href.
 *   also: other path prefixes that belong to the section (e.g. '/retaliatory').
 */

/** @type {NavSection[]} */
export const NAV = [
	{ label: 'About', href: '/about', colour: 'var(--brandYellow)' },
	{
		label: 'Direct exposure',
		href: '/exposure',
		also: ['/retaliatory'],
		colour: 'var(--brandPurple)',
		groups: [
			{ links: [{ label: 'Overview', href: '/exposure' }] },
			{
				heading: 'Interactive map',
				links: [
					{ label: 'Canada', long: 'Interactive map: Canada', href: '/exposure/map', date: `Updated ${shortMonth(MAP_UPDATED)}` },
					{ label: 'U.S.', long: 'Interactive map: U.S.', href: '/retaliatory', date: `Updated ${shortMonth(US_UPDATED)}` }
				]
			},
			{
				heading: 'Rankings',
				links: [
					{ label: 'Canada', long: 'Rankings: Canada', href: '/exposure/rankings', date: `Updated ${shortMonth(RANKINGS_UPDATED)}` },
					{ label: 'U.S.', long: 'Rankings: U.S.', href: '/retaliatory/rankings', date: `Updated ${shortMonth(US_UPDATED)}` }
				]
			},
			{
				heading: 'Posts',
				links: [
					// publication order, oldest first
					{ label: 'Lumber tariffs', href: '/exposure/lumber', date: 'Feb 2026' },
					{ label: 'Truck tariffs', href: '/exposure/trucks', date: 'Feb 2026' },
					{ label: 'Section 338 tariffs', href: '/exposure/section-338', date: 'Oct 2026' }
				]
			}
		]
	},
	{
		label: 'Scenarios',
		href: '/scenarios',
		colour: 'var(--brandPink)',
		groups: [
			{
				links: [
					{ label: 'Overview', href: '/scenarios' },
					{ label: 'Summary report', href: '/scenarios/summary-report', date: shortMonth(SCENARIOS_PUBLISHED) },
					{ label: 'Interactive map', href: '/scenarios/map', date: shortMonth(SCENARIOS_PUBLISHED) },
					{ label: 'Rankings', href: '/scenarios/rankings', date: shortMonth(SCENARIOS_PUBLISHED) }
				]
			}
		]
	},
	{ label: 'Current tariffs', href: '/current-tariffs', colour: 'var(--brandLightBlue)' },
	// only one travel post so far, so link straight to it (no dropdown)
	{ label: 'Canada–U.S. travel', href: '/travel/canada-us-visits', match: '/travel', colour: 'var(--brandRed)' }
];

/** True when `pathname` is inside `href` (or equal to it). */
export function isActive(pathname, href) {
	const p = pathname.replace(/\/$/, '') || '/';
	return p === href || (href !== '/' && p.startsWith(href + '/'));
}

/** True when `pathname` is in nav section `s` (its href or match, or one of its `also` prefixes). */
export function inSection(pathname, s) {
	return [s.match ?? s.href, ...(s.also ?? [])].some((p) => isActive(pathname, p));
}

/** The nav section a site path (e.g. '/exposure/lumber') belongs to, or undefined. */
export function sectionFor(pathname) {
	return NAV.find((s) => inSection(pathname, s));
}

/** The section colour for a site path, or DEFAULT_COLOUR. */
export function colourFor(pathname) {
	return sectionFor(pathname)?.colour ?? DEFAULT_COLOUR;
}
