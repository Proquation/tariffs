<!--
	U.S. counties exposed to Canada's counter-tariffs: controls + notes for MapPage.
	The U.S.-side mirror of the Canadian direct-exposure map (../exposure/ExposureMap.svelte).

	Selection state is mirrored to the URL so any view can be shared, e.g.
	/mt/retaliatory?layer=upper&metric=count
-->
<script>
	import MapPage from '../MapPage.svelte';
	import ToggleGroup from '../ToggleGroup.svelte';
	import { root } from '$lib/site/paths.js';
	import { syncUrlState } from '$lib/utils/urlState.svelte.js';
	import { DEFAULTS, GEOGRAPHIES, LAYERS, LISTS, METRICS, UPDATED, US_VIEW, resolveSelection } from './config.js';

	let sel = $state({ ...DEFAULTS });
	syncUrlState(
		sel,
		{
			list: { values: LISTS.map((l) => l.code) },
			layer: { values: LAYERS.map((l) => l.value) },
			metric: { values: METRICS.map((m) => m.value) }
		},
		DEFAULTS
	);

	const selection = $derived(resolveSelection(sel));
	const isPolitics = $derived(sel.layer === 'politics');
</script>

<MapPage
	title="Mapping U.S. exposure to Canada's counter-tariffs"
	geographies={GEOGRAPHIES}
	view={selection.view}
	format={selection.format}
	description={selection.description}
	formatBreak={selection.formatBreak}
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
		{#if LISTS.length > 1}
			<label class="control-label" for="list-select">Select the goods subject to Canada's counter-tariffs:</label>
			<select id="list-select" bind:value={sel.list}>
				{#each LISTS as l (l.code)}
					<option value={l.code}>{l.label}</option>
				{/each}
			</select>
			{#if selection.list.note}
				<p class="control-note">{selection.list.note}</p>
			{/if}
		{/if}

		<p class="control-label">Show:</p>
		<ToggleGroup label="Layer" options={LAYERS} bind:value={sel.layer} />

		{#if !isPolitics}
			<p class="control-label">Choose how to display this indicator:</p>
			<ToggleGroup label="Display" options={METRICS} bind:value={sel.metric} />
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
				<b>Exposed jobs</b>: jobs in each industry × the industry's tariffed exports to Canada ÷ its exports to the world.
				This is the same weighting as the Canadian map.
			</li>
			<li><b>Upper bound</b>: every job in an industry that makes at least one tariffed product.</li>
			<li><b>2024 vote</b>: presidential election margin, for comparison.</li>
		</ul>
		<p>
			Sectors group the tariffed products by HS chapter. Exposed jobs add up across sectors to the all-goods total. Upper
			bounds do not: an industry that makes tariffed products in two sectors (steel mills that also make machinery
			parts, say) counts in full in both.
		</p>
		<p>
			Note: the U.S. Bureau of Labor Statistics withholds employment for many small county-industry cells. These are
			estimated from state totals, so values for small counties are approximate. Connecticut is shown by its nine
			planning regions, which replaced its counties in federal statistics in 2022. Alaska and Puerto Rico have no
			county-level election results. Automobiles are included in full, although
			Canada's counter-tariff on vehicles applies only to non-CUSMA-compliant vehicles and content, so exposure in
			auto-producing counties is overstated.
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
