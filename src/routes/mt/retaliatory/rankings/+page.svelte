<script>
	import PageTitle from '$lib/components/layout/PageTitle.svelte';
	import { root } from '$lib/site/paths.js';
	import Seo from '$lib/components/post/Seo.svelte';
	import AuthorDate from '$lib/components/post/AuthorDate.svelte';
	import MsaRankingChart from '$lib/components/charts/rankings/MsaRankingChart.svelte';
	import Footer from '$lib/components/layout/Footer.svelte';

	// PLACEHOLDER TEXT: every "Lorem ipsum" paragraph below is to be written.
</script>

<Seo
	title="Ranking U.S. metropolitan areas by their potential direct exposure to Canada's counter-tariffs"
	description="Compare U.S. metropolitan areas by the number and share of jobs potentially exposed to Canada's counter-tariffs."
/>

<svelte:head>
	<!-- experimental page: keep it out of search engines until it's published -->
	<meta name="robots" content="noindex" />
</svelte:head>

<main>
	<div class="two-col">
		<div class="article">
			<!-- intro: on one-column screens the chart comes right after this, before the first heading -->
			<div class="article-intro">
				<PageTitle title="Ranking U.S. metropolitan areas by their potential direct exposure to Canada's counter-tariffs" />

				<AuthorDate authors="Lorem Ipsum and Dolor Sit Amet" date="Experimental, not yet published. Data updated December 2026." />

				<p>
					Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore
					magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo
					consequat.
				</p>

				<p>
					Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.
					Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.
				</p>
			</div>

			<div class="article-body">
				<h2>Lorem ipsum dolor sit amet</h2>

				<p>
					Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer nec odio. Praesent libero. Sed cursus ante
					dapibus diam. Sed nisi. Nulla quis sem at nibh elementum imperdiet. Duis sagittis ipsum. Praesent mauris.
				</p>

				<p>
					Fusce nec tellus sed augue semper porta. Mauris massa. Vestibulum lacinia arcu eget nulla. Class aptent taciti
					sociosqu ad litora torquent per conubia nostra, per inceptos himenaeos.
				</p>

				<h2>Consectetur adipiscing elit</h2>

				<p>
					See also the <a href="{root}/retaliatory">county map of U.S. exposure to Canada's counter-tariffs</a> and the
					<a href="{root}/exposure/rankings">rankings of Canadian urban areas</a>.
				</p>

				<p>
					Curabitur sodales ligula in libero. Sed dignissim lacinia nunc. Curabitur tortor. Pellentesque nibh. Aenean quam.
					In scelerisque sem at dolor. Maecenas mattis. Sed convallis tristique sem. Proin ut ligula vel nunc egestas
					porttitor.
				</p>

				<h2>Sed do eiusmod tempor</h2>

				<p>
					Morbi lectus risus, iaculis vel, suscipit quis, luctus non, massa. Fusce ac turpis quis ligula lacinia aliquet.
					Mauris ipsum. Nulla metus metus, ullamcorper vel, tincidunt sed, euismod in, nibh.
				</p>

				<ul>
					<li><b>Lorem ipsum</b> dolor sit amet, consectetur adipiscing elit.</li>
					<li><b>Quisque volutpat</b> condimentum velit.</li>
					<li><b>Nam nec ante</b> sed lacinia, urna non tincidunt mattis.</li>
				</ul>

				<h2>Data sources list:</h2>
				<p>Estimates in these charts were created by combining data from the following sources:</p>
				<ul>
					<li>Complete list of U.S. products subject to counter-tariffs (Department of Finance Canada)</li>
					<li>HS10 to NAICS concordance, imports (Statistics Canada)</li>
					<li>NAICS Canada 2022 classification structure (Statistics Canada)</li>
					<li>Canadian International Merchandise Trade Web Application, 2024 imports from the U.S. (Statistics Canada Catalogue No. 71-607-X2021004)</li>
					<li>U.S. international trade in goods by NAICS, 2024 exports (U.S. Census Bureau)</li>
					<li>Quarterly Census of Employment and Wages, 2024 annual averages (U.S. Bureau of Labor Statistics)</li>
					<li>LEHD Origin-Destination Employment Statistics (LODES 8), 2023 (U.S. Census Bureau)</li>
					<li>Core based statistical area delineations, July 2023 (U.S. Office of Management and Budget / U.S. Census Bureau)</li>
				</ul>
				<p>
					For detailed data descriptions and processing steps, see
					<a href="https://github.com/schoolofcities/tariffs/tree/main/analysis/retaliatory" target="_blank" rel="noopener">analysis/retaliatory</a>.
				</p>
			</div>
		</div>

		<aside class="chart-col" aria-label="Metropolitan area rankings chart">
			<MsaRankingChart />
		</aside>
	</div>

	<Footer />
</main>

<style>
	/* same layout as the Canadian rankings page (exposure/rankings) */
	.two-col {
		--col-right: 560px;
	}

	@media (max-width: 1200px) {
		.chart-col {
			margin-top: 20px;
			padding-top: 10px;
			border-top: 1px solid var(--brandLightBlue);
		}
	}

	/* one column: intro, then the chart, then the rest of the text */
	@media (max-width: 1200px) {
		.article {
			display: contents;
		}
		.article-intro {
			order: 1;
		}
		.chart-col {
			order: 2;
		}
		.article-body {
			order: 3;
		}
	}
</style>
