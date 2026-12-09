<!--
	U.S. counties exposed to Canada's counter-tariffs: controls + notes for MapPage.
	The U.S.-side mirror of the Canadian direct-exposure map (../exposure/ExposureMap.svelte).

	Selection state is mirrored to the URL so any view can be shared, e.g.
	/mt/retaliatory?layer=upper&metric=count
	/mt/retaliatory?compare=on&layer2=politics   (side by side: map A vs. map B)
-->
<script>
	import MapPage from '../MapPage.svelte';
	import ToggleGroup from '../ToggleGroup.svelte';
	import { root } from '$lib/site/paths.js';
	import { syncUrlState } from '$lib/utils/urlState.svelte.js';
	import { COMPARE, DEFAULTS, GEOGRAPHIES, LAYERS, LISTS, METRICS, UPDATED, US_VIEW, resolveSelection } from './config.js';

	let sel = $state({ ...DEFAULTS });
	const lists = { values: LISTS.map((l) => l.code) };
	const layers = { values: LAYERS.map((l) => l.value) };
	const metrics = { values: METRICS.map((m) => m.value) };
	syncUrlState(
		sel,
		{
			list: lists,
			layer: layers,
			metric: metrics,
			compare: { values: COMPARE.map((c) => c.value) },
			list2: lists,
			layer2: layers,
			metric2: metrics
		},
		DEFAULTS
	);

	// Map A uses list/layer/metric, map B list2/layer2/metric2. The pickers
	// snippet below edits either set through these accessors.
	const sideA = {
		get list() { return sel.list; }, set list(v) { sel.list = v; },
		get layer() { return sel.layer; }, set layer(v) { sel.layer = v; },
		get metric() { return sel.metric; }, set metric(v) { sel.metric = v; }
	};
	const sideB = {
		get list() { return sel.list2; }, set list(v) { sel.list2 = v; },
		get layer() { return sel.layer2; }, set layer(v) { sel.layer2 = v; },
		get metric() { return sel.metric2; }, set metric(v) { sel.metric2 = v; }
	};

	// exposure measures on one row, the election layer on its own (five don't fit in one row)
	const MEASURE_LAYERS = LAYERS.filter((l) => l.value !== 'politics');
	const CONTEXT_LAYERS = LAYERS.filter((l) => l.value === 'politics').map((l) => ({ ...l, label: '2024 presidential vote' }));

	const selection = $derived(resolveSelection(sel));
	const selectionB = $derived(resolveSelection({ list: sel.list2, layer: sel.layer2, metric: sel.metric2 }));
	const comparing = $derived(sel.compare === 'on');
	const compare = $derived(
		comparing
			? {
					view: selectionB.view,
					format: selectionB.format,
					description: selectionB.description,
					formatBreak: selectionB.formatBreak,
					label: selectionB.label
				}
			: null
	);
</script>

{#snippet pickers(side, id)}
	{#if LISTS.length > 1 && side.layer !== 'politics'}
		<label class="control-label" for="list-select-{id}">Select the goods subject to Canada's counter-tariffs:</label>
		<select id="list-select-{id}" bind:value={side.list}>
			{#each LISTS as l (l.code)}
				<option value={l.code}>{l.label}</option>
			{/each}
		</select>
		{@const note = LISTS.find((l) => l.code === side.list)?.note}
		{#if note}<p class="control-note">{note}</p>{/if}
	{/if}

	<p class="control-label">Select an indicator:</p>
	<ToggleGroup label="Indicator" options={MEASURE_LAYERS} bind:value={side.layer} />
	<p class="control-label">Or show, for comparison:</p>
	<ToggleGroup label="Context" options={CONTEXT_LAYERS} bind:value={side.layer} />

	{#if side.layer !== 'politics'}
		<p class="control-label">Choose how to display this indicator:</p>
		<ToggleGroup label="Display" options={METRICS} bind:value={side.metric} />
	{/if}
{/snippet}

<MapPage
	title="Mapping U.S. exposure to Canada's counter-tariffs"
	geographies={GEOGRAPHIES}
	view={selection.view}
	format={selection.format}
	description={selection.description}
	formatBreak={selection.formatBreak}
	label={selection.label}
	{compare}
	initialView={US_VIEW}
	searchCountries="us"
	basemapOptions={{ cities: 'populated-places-us.geojson', censusDivisions: false }}
>
	{#snippet byline()}
		<p>
			<i>Experimental, not yet published. Data updated {UPDATED}.</i>
		</p>
	{/snippet}

	{#snippet controls()}
		<p class="control-label">Compare two views:</p>
		<ToggleGroup label="Compare" options={COMPARE} bind:value={sel.compare} />

		{#if comparing}
			<h3 class="side-heading"><span class="side-tag">A</span> <span class="wide">Left</span><span class="narrow">Top</span> map</h3>
			{@render pickers(sideA, 'a')}
			<h3 class="side-heading"><span class="side-tag">B</span> <span class="wide">Right</span><span class="narrow">Bottom</span> map</h3>
			{@render pickers(sideB, 'b')}
		{:else}
			{@render pickers(sideA, 'a')}
		{/if}
	{/snippet}

	{#snippet notes()}
		<p>
			This map is the U.S.-side mirror of our
			<a href="{root}/exposure/map">map of Canadian exposure to U.S. tariffs</a>. It estimates where U.S. jobs are in
			industries that make goods subject to Canada's counter-tariffs, weighted by how much of each industry's exports
			go to Canada and face a counter-tariff.
		</p>
		<ul>
			<li>
				<b>Employees (work)</b>: jobs in each industry × the industry's tariffed exports % share to Canada vs. the world,
				by work location. This is the same weighting as the Canadian map.
			</li>
			<li>
				<b>Employees (home)</b>: the same jobs, by where the workers live. Each county's exposed jobs are shared out
				among the counties its goods-producing workers commute from (Census Bureau LODES, 2023), as a share of all
				jobs held by the county's residents.
			</li>
			<!-- <li><b>Upper bound</b>: every job (by work location) in an industry that makes at least one tariffed product.</li> -->
			<li>
				<b>Businesses</b>: establishments in an industry that makes at least one tariffed product, not weighted (as on
				the Canadian map), as a share of all establishments.
			</li>
			<li><b>2024 vote</b>: presidential election margin, for comparison.</li>
		</ul>
		<p>
			Use <b>Side by side</b> to compare two views, e.g. a sector against all goods, or exposure against the 2024 vote.
			See also the <a href="{root}/retaliatory/rankings">rankings of U.S. metropolitan areas</a>.
		</p>
		<p>
			Sectors group the tariffed products by HS chapter. Exposed jobs add up across sectors to the all-goods total. Upper
			bounds do not: an industry that makes tariffed products in two sectors (steel mills that also make machinery
			parts, say) counts in full in both.
		</p>
		<p>
			Note: the U.S. Bureau of Labor Statistics suppresses employment for many small county industries. These are
			estimated from state totals and broader industry codes, so values for small counties are approximate. Connecticut is shown by its nine
			planning regions, which replaced its counties in federal statistics in 2022. Alaska has no county-level
			election results. 
			Canada's counter-tariff on auto vehicles applies only to non-CUSMA-compliant vehicles and content, so exposure in
			auto-producing counties may be overstated as we cannot control for this variable.
		</p>
		<h2>Data sources</h2>
		<p>All layers on this map are based on counter-tariffs as of {selection.list.asOf}.</p>
		<ul>
			<li>Complete list of U.S. products subject to counter-tariffs (Department of Finance Canada)</li>
			<li>HS10 to NAICS concordance, imports (Statistics Canada)</li>
			<li>NAICS Canada 2022 classification structure (Statistics Canada)</li>
			<li>Canadian International Merchandise Trade Web Application, 2024 imports from the U.S. (Statistics Canada Catalogue No. 71-607-X2021004)</li>
			<li>U.S. international trade in goods by NAICS, 2024 exports (U.S. Census Bureau)</li>
			<li>Quarterly Census of Employment and Wages, 2024 annual averages (U.S. Bureau of Labor Statistics)</li>
			<li>LEHD Origin-Destination Employment Statistics (LODES 8), 2023 (U.S. Census Bureau)</li>
			<li>County boundaries, 2024 cartographic boundary file (U.S. Census Bureau)</li>
			<li>
				2024 presidential election results by county (<a
					href="https://github.com/tonmcg/US_County_Level_Election_Results_08-24"
					target="_blank"
					rel="noopener">tonmcg/US_County_Level_Election_Results_08-24</a
				>)
			</li>
		</ul>
		<p>
			Methods and code:
			<a href="https://github.com/schoolofcities/tariffs/tree/main/analysis/retaliatory" target="_blank" rel="noopener">analysis/retaliatory</a>.
		</p>
	{/snippet}
</MapPage>

<style>
	.side-heading {
		margin: 22px 0 0;
		padding-top: 10px;
		border-top: 1px dashed var(--brandGray);
		font-size: 18px;
	}

	.side-tag {
		display: inline-block;
		min-width: 18px;
		padding: 0 4px;
		border-radius: 3px;
		background: var(--brandDarkBlue);
		color: var(--brandWhite);
		font-family: OpenSansBold, sans-serif;
		font-size: 12px;
		line-height: 18px;
		text-align: center;
		vertical-align: 2px;
	}

	.narrow {
		display: none;
	}

	/* maps are stacked on narrow screens */
	@media (max-width: 840px) {
		.wide {
			display: none;
		}
		.narrow {
			display: inline;
		}
	}
</style>
