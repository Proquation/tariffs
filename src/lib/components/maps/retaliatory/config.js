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
// where <list> is a LISTS code: sep26 (all goods) or sep26_<sector> (one sector).
import { base } from '$app/paths';
import { GRADUATED_COLOURS, formatCount } from '../exposure/config.js';

// Sector values are often a few hundredths of a percent: two decimals below 1%
const formatPercent = (v) => `${(Math.abs(v) * 100).toFixed(Math.abs(v) < 0.01 ? 2 : 1)}%`;

// Legend ticks: up to two decimals for small percents (0.25%), as integers for counts
const formatBreak = (metric) => (b) =>
	metric === 'percent' ? `${+(b * 100).toFixed(2)}%` : b.toLocaleString('en-CA');

export const UPDATED = 'December 2026';

// Dropdown order = array order. `code` is the column prefix in counties.json.
// Sectors are groups of HS chapters, set in the R script (step 1).
// `breaks` overrides the layer's legend breaks (see LAYERS) for that list.
// PROVISIONAL: the sector breaks below are a first guess. After the next R run,
// replace them with the suggested breaks the script prints at the end of step 8.
const SECTOR_BREAKS = {
	weighted: { percent: [0.0005, 0.001, 0.0025, 0.005], count: [5, 25, 100, 500] },
	upper: { percent: [0.0025, 0.005, 0.01, 0.025], count: [25, 100, 500, 2500] }
};
const AS_OF = 'September 8, 2026';
export const LISTS = [
	{ code: 'sep26', label: 'All goods subject to tariffs (effective September 8, 2026)', subject: "Canada's counter-tariffs", asOf: AS_OF },
	{ code: 'sep26_autos', label: 'Motor vehicles and parts', subject: "Canada's counter-tariffs on motor vehicles and parts", note: 'HS chapter 87.', asOf: AS_OF, breaks: SECTOR_BREAKS },
	{ code: 'sep26_steel', label: 'Steel', subject: "Canada's counter-tariffs on steel and steel products", note: 'HS chapters 72–73: iron and steel, and articles of iron or steel.', asOf: AS_OF, breaks: SECTOR_BREAKS },
	{ code: 'sep26_alum', label: 'Aluminum', subject: "Canada's counter-tariffs on aluminum and aluminum products", note: 'HS chapter 76.', asOf: AS_OF, breaks: SECTOR_BREAKS },
	{ code: 'sep26_mach', label: 'Machinery, appliances and electrical', subject: "Canada's counter-tariffs on machinery, appliances and electrical goods", note: 'HS chapters 84–86: machinery, household appliances, electrical equipment and rail equipment.', asOf: AS_OF, breaks: SECTOR_BREAKS },
	{ code: 'sep26_wood', label: 'Wood and paper', subject: "Canada's counter-tariffs on wood and paper products", note: 'HS chapters 44, 47–49: wood, pulp, paper and printed products.', asOf: AS_OF, breaks: SECTOR_BREAKS },
	{ code: 'sep26_other', label: 'Food, clothing and other goods', subject: "Canada's counter-tariffs on food, clothing and other goods", note: 'All other tariffed products: dairy and food, clothing and carpets, cosmetics, plastics, tools, furniture, toys and more.', asOf: AS_OF, breaks: SECTOR_BREAKS }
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
		// split at 0 (no neutral class): D+20+, D 0-20, R 0-20, R 20-50, R+50+
		breaks: [-0.2, 0, 0.2, 0.5]
	}
];

export const METRICS = [
	{ value: 'percent', label: 'Percent' },
	{ value: 'count', label: 'Total' }
];

// Democratic blue | Republican red, darker = wider margin
export const POLITICS_COLOURS = ['#0055A4', '#6b9bd6', '#ec8a8a', '#E81B23', '#9b0a10'];

// Circle sizes for the Total view. Smaller than the Canadian map's
// (GRADUATED_SIZES = [5, 9, 15, 24, 34]): at national zoom only the two largest
// classes are drawn, and U.S. metros sit much closer together.
export const US_SIZES = [5, 9, 13, 17, 23];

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
			formatBreak: (b) => (b === 0 ? 'Even' : `${b > 0 ? 'R' : 'D'}+${Math.round(Math.abs(b) * 100)}`),
			view: { geo: 'county', mode: 'fill', column: lay.column, breaks: lay.breaks, colours: POLITICS_COLOURS, sizes: US_SIZES }
		};
	}

	const isPercent = metric === 'percent';
	const key = isPercent ? 'percent' : 'count';
	return {
		list: l,
		layer: lay,
		description: `${lay.lead[key]} directly exposed to ${l.subject} (as of ${l.asOf})`,
		format: (v) => (v == null ? 'No data' : isPercent ? formatPercent(v) : formatCount(v)),
		formatBreak: formatBreak(metric),
		view: {
			geo: 'county',
			mode: isPercent ? 'fill' : 'circle',
			column: `${l.code}${lay.suffix[key]}`,
			breaks: (l.breaks?.[lay.value] ?? lay.breaks)[key],
			colours: GRADUATED_COLOURS,
			sizes: US_SIZES
		}
	};
}
