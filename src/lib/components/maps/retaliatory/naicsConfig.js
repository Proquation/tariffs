// Configuration for the 6-digit vs 4-digit comparison page (/mt/retaliatory/naics).
// Experimental: compares the main map's 6-digit industry detail with 4-digit
// industry groups, each with or without estimates for hidden QCEW cells.
//
// Data: static/data/retaliatory/counties_naics.json, written by step 12 of
// analysis/retaliatory/counter_tariff_exposure.Rmd. Columns
//   <detail>_<list>_<estimates>_<pct|jobs>
// detail:    n6 (6-digit industries) | n4 (4-digit industry groups)
// list:      a LISTS code from config.js (sep26, sep26_steel, ...)
// estimates: est (hidden cells estimated, as on the main map) | pub (published jobs only)
import { base } from '$app/paths';
import { GRADUATED_COLOURS } from '../exposure/config.js';
import { GEOGRAPHIES as MAIN_GEOGRAPHIES, LISTS, US_SIZES, ZERO_COLOUR, formatCount, formatPercent } from './config.js';

export { LISTS };

export const DETAILS = [
	{ value: 'n6', label: '6-digit', long: '6-digit industries (as on the main map)' },
	{ value: 'n4', label: '4-digit', long: '4-digit industry groups' }
];

export const ESTIMATES = [
	{ value: 'est', label: 'With estimates', long: 'hidden jobs estimated' },
	{ value: 'pub', label: 'Published only', long: 'published jobs only' }
];

export const METRICS = [
	{ value: 'percent', label: 'Percent' },
	{ value: 'count', label: 'Total' }
];

export const COMPARE = [
	{ value: 'on', label: 'Side by side' },
	{ value: 'off', label: 'One map' }
];

export const GEOGRAPHIES = {
	county: { ...MAIN_GEOGRAPHIES.county, data: `${base}/data/retaliatory/counties_naics.json` }
};

// Same scales as Employees (work) on the main map, shared by all four versions
// so the maps compare directly.
const BREAKS = { percent: [0.0025, 0.005, 0.01, 0.02], count: [25, 100, 500, 2000] };
const SECTOR_BREAKS = { percent: [0.00025, 0.0005, 0.001, 0.0025], count: [5, 25, 100, 250] };

export const DEFAULTS = {
	compare: 'on',
	list: LISTS[0].code,
	metric: 'percent',
	detail: 'n6',
	estimates: 'est',
	detail2: 'n4',
	estimates2: 'est'
};

// Percent maps use a virtual column "<column>_z":
//   With estimates: 0 = no business in any exposed industry (white, "0%").
//   Published only: no estimates are used at all, so any county without
//     published exposed jobs is "no data" (grey), whether its jobs are hidden
//     or it has no exposed business.
const Z = '_z';
export function derive(data, column) {
	if (!column.endsWith(Z)) return null;
	const name = column.slice(0, -Z.length);
	const base = data.cols[name];
	if (!base) return null;
	return name.includes('_pub_') ? base.map((v) => (v === 0 ? null : v)) : base;
}

const formatBreak = (metric) => (b) =>
	metric === 'percent' ? `${+(b * 100).toFixed(2)}%` : b.toLocaleString('en-CA');

/** Resolve one map's selection to what MapPage needs. */
export function resolveSelection({ list, metric, detail, estimates }) {
	const l = LISTS.find((x) => x.code === list) ?? LISTS[0];
	const d = DETAILS.find((x) => x.value === detail) ?? DETAILS[0];
	const e = ESTIMATES.find((x) => x.value === estimates) ?? ESTIMATES[0];
	const isPercent = metric === 'percent';
	const key = isPercent ? 'percent' : 'count';
	return {
		label: `${d.label} · ${e.label} · ${l.short}`,
		description: `${isPercent ? 'Estimated % of employees' : 'Estimated number of employees'} (by work location) directly exposed to ${l.subject}: ${d.long}, ${e.long}`,
		format: (v) =>
			v == null
				? e.value === 'pub' ? 'No published data' : 'No data'
				: v === 0 ? (isPercent ? '0% (no exposed businesses)' : '0') : isPercent ? formatPercent(v) : formatCount(v),
		formatBreak: formatBreak(metric),
		view: {
			geo: 'county',
			mode: isPercent ? 'fill' : 'circle',
			column: `${d.value}_${l.code}_${e.value}_${isPercent ? 'pct' + Z : 'jobs'}`,
			...(e.value === 'est' ? { zeroColour: ZERO_COLOUR, zeroLabel: '0%' } : { noDataLabel: 'no published data' }),
			breaks: (l.code === LISTS[0].code ? BREAKS : SECTOR_BREAKS)[key],
			colours: GRADUATED_COLOURS,
			sizes: US_SIZES
		}
	};
}
