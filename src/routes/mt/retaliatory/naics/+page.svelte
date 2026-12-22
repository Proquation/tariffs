<script>
	import Seo from '$lib/components/post/Seo.svelte';
	import RetaliatoryNaicsMap from '$lib/components/maps/retaliatory/RetaliatoryNaicsMap.svelte';
</script>

<Seo
	title="U.S. exposure to Canada's counter-tariffs: 6-digit vs 4-digit industries"
	description="Experimental methods comparison: county exposure with 6-digit vs 4-digit industry detail, with and without estimates for hidden data."
/>

<svelte:head>
	<!-- experimental page: keep it out of search engines -->
	<meta name="robots" content="noindex" />
</svelte:head>

<RetaliatoryNaicsMap />
