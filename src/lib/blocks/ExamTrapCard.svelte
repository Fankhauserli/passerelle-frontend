<script lang="ts">
	import { AlertTriangle } from '@lucide/svelte';
	import MarkdownView from '$lib/components/MarkdownView.svelte';

	let {
		title = 'Prüfungsfalle',
		body_md
	}: {
		title?: string;
		body_md: string;
	} = $props();
</script>

<aside class="exam-trap" role="note">
	<div class="exam-trap-aside">
		<AlertTriangle size={18} strokeWidth={1.9} aria-hidden="true" />
		<div>
			<small>PRÜFUNGSFALLE</small>
			<strong><MarkdownView markdown={title} inline variant="faden" /></strong>
		</div>
	</div>
	<div class="exam-trap-body">
		<MarkdownView markdown={body_md} compact variant="faden" />
	</div>
</aside>
