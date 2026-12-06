// Configuration for the U.S. counties map of Canada's counter-tariffs
// (/mt/retaliatory). Experimental: not linked from the site nav yet.
//
// Mirror of the Canadian direct-exposure map (../exposure/config.js), using the
// same map engine (AreaMap), colours and legend. The data come from
// analysis/retaliatory/counter_tariff_exposure.Rmd:
//
//   static/tiles/retaliatory/us-counties.pmtiles   county shapes (FIPS code only)
//   static/data/retaliatory/counties.json          values per county, joined on FIPS
//
// Lookup columns (fractions for percents, 0.01 = 1%):
//   <list>_pct, <list>_jobs           export-weighted exposure (Canada-page method)
//   <list>_pct_max, <list>_jobs_max   upper bound: every job in an exposed industry
//   <list>_imputed                    share of <list>_jobs filled in from state totals
//   all_emp, rep_margin               all jobs (2024); 2024 presidential margin
import { base } from '$app/paths';
import { GRADUATED_COLOURS, GRADUATED_SIZES, formatPercent, formatCount } from '../exposure/config.js';

// Legend ticks: up to two decimals for small percents (0.25%), as integers for counts
const formatBreak = (metric) => (b) =>
	metric === 'percent' ? `${+(b * 100).toFixed(2)}%` : b.toLocaleString('en-CA');

export const UPDATED = 'December 2026';

// One entry per counter-tariff list the R script has been run for.
export const LISTS = [
	{ code: 'sep26', label: 'Counter-tariffs in effect from September 8, 2026', asOf: 'September 8, 2026' }
];

export const GEOGRAPHIES = {
	county: {
		label: 'Counties',
		tiles: `${base}/tiles/retaliatory/us-counties.pmtiles`,
		sourceLayer: 'counties',
		idField: 'area_fips',
		data: `${base}/data/retaliatory/counties.json`,
		linePaint: {
			'line-color': '#808080',
			'line-width': ['interpolate', ['linear'], ['zoom'], 3, 0.3, 10, 1.5],
			'line-opacity': 0.3
		}
	}
};

// Contiguous U.S. on load; the re-centre button returns here.
export const US_VIEW = { center: [-96, 38.5], zoom: 3.4, minZoom: 1, maxZoom: 11.9, pitch: 5 };

// What to colour the map by. Breaks: 4 class breaks -> 5 classes, set from the
// December 2026 run so each class holds a few hundred counties.
export const LAYERS = [
	{
		value: 'weighted',
		label: 'Exposed jobs',
		lead: { percent: 'Estimated % of jobs', count: 'Estimated number of jobs' },
		suffix: { percent: '_pct', count: '_jobs' },
		breaks: { percent: [0.0025, 0.005, 0.01, 0.02], count: [25, 100, 500, 2000] }
	},
	{
		value: 'upper',
		label: 'Upper bound',
		lead: { percent: 'Upper bound: % of jobs', count: 'Upper bound: number of jobs' },
		suffix: { percent: '_pct_max', count: '_jobs_max' },
		breaks: { percent: [0.01, 0.025, 0.05, 0.1], count: [100, 500, 2500, 10000] }
	},
	{
		value: 'politics',
		label: '2024 vote',
		column: 'rep_margin',
		breaks: [-0.3, -0.1, 0.1, 0.3]
	}
];

export const METRICS = [
	{ value: 'percent', label: 'Percent' },
	{ value: 'count', label: 'Total' }
];

// Democratic blue -> even -> Republican red
export const POLITICS_COLOURS = ['#0055A4', '#89a9d1', '#f2f2f2', '#d08080', '#E81B23'];

export const DEFAULTS = { list: LISTS[0].code, layer: 'weighted', metric: 'percent' };

const margin = (v) => (Math.abs(v) < 0.0005 ? 'Even' : `${v > 0 ? 'R' : 'D'}+${(Math.abs(v) * 100).toFixed(1)}`);

/** Resolve the UI selection to everything the map + legend need. */
export function resolveSelection({ list, layer, metric }) {
	const l = LISTS.find((x) => x.code === list) ?? LISTS[0];
	const lay = LAYERS.find((x) => x.value === layer) ?? LAYERS[0];

	if (lay.value === 'politics') {
		return {
			list: l,
			layer: lay,
			description: '2024 presidential election margin (Republican minus Democratic share of the vote)',
			format: (v) => (v == null ? 'No data' : margin(v)),
			formatBreak: (b) => margin(b),
			view: { geo: 'county', mode: 'fill', column: lay.column, breaks: lay.breaks, colours: POLITICS_COLOURS, sizes: GRADUATED_SIZES }
		};
	}

	const isPercent = metric === 'percent';
	const key = isPercent ? 'percent' : 'count';
	return {
		list: l,
		layer: lay,
		description: `${lay.lead[key]} directly exposed to Canada's counter-tariffs (as of ${l.asOf})`,
		format: (v) => (v == null ? 'No data' : isPercent ? formatPercent(v) : formatCount(v)),
		formatBreak: formatBreak(metric),
		view: {
			geo: 'county',
			mode: isPercent ? 'fill' : 'circle',
			column: `${l.code}${lay.suffix[key]}`,
			breaks: lay.breaks[key],
			colours: GRADUATED_COLOURS,
			sizes: GRADUATED_SIZES
		}
	};
}
