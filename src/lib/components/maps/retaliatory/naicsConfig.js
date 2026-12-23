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
import { GEOGRAPHIES as MAIN_GEOGRAPHIES, LISTS, US_SIZES, formatCount, formatPercent } from './config.js';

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

// Percent maps use a virtual column "<column>_nz" in which 0 becomes null, so
// counties with no exposed jobs (or none published) are grey, like no data:
// that grey area is what "Published only" leaves out.
const NZ = '_nz';
export function derive(data, column) {
	if (!column.endsWith(NZ)) return null;
	const base = data.cols[column.slice(0, -NZ.length)];
	return base ? base.map((v) => (v === 0 ? null : v)) : null;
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
		format: (v) => (v == null ? (isPercent ? '0 or no data' : 'No data') : isPercent ? formatPercent(v) : formatCount(v)),
		formatBreak: formatBreak(metric),
		view: {
			geo: 'county',
			mode: isPercent ? 'fill' : 'circle',
			column: `${d.value}_${l.code}_${e.value}_${isPercent ? 'pct' + NZ : 'jobs'}`,
			noDataLabel: '0 or no data',
			breaks: (l.code === LISTS[0].code ? BREAKS : SECTOR_BREAKS)[key],
			colours: GRADUATED_COLOURS,
			sizes: US_SIZES
		}
	};
}
