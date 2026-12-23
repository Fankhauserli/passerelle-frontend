<script lang="ts">
	import '$lib/styles/legal.css';
	import { LEGAL_EMAIL, LEGAL_UPDATED, LEGAL_VERSION } from '$lib/legal/config';

	let {
		kicker,
		title,
		lede,
		toc,
		children
	}: {
		kicker: string;
		title: string;
		lede: string;
		toc: Array<{ id: string; label: string }>;
		children?: import('svelte').Snippet;
	} = $props();
</script>

<svelte:head>
	<title>{title} — Passerelle 2027</title>
	<meta name="description" content={lede} />
</svelte:head>

<div class="legal-page">
	<aside class="legal-rail" aria-label="Rechtliches">
		<p class="legal-kicker">{kicker}</p>
		<h1 class="legal-title">{title}</h1>
		<p class="legal-lede">{lede}</p>
		<p class="legal-updated">Stand: {LEGAL_UPDATED} · Version {LEGAL_VERSION}</p>
		<nav class="legal-toc" aria-label="Abschnitte dieser Seite">
			{#each toc as item (item.id)}
				<a href={`#${item.id}`}>{item.label}</a>
			{/each}
		</nav>
		<div class="legal-contact">
			<span>Fragen oder Anliegen</span>
			<a href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a>
		</div>
	</aside>

	<main class="legal-main" id="legal-content">
		<article class="legal-prose">
			{@render children?.()}
		</article>
	</main>
</div>
