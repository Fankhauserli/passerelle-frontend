<script lang="ts">
	import { Check, Minus, X } from '@lucide/svelte';
	import MarkdownView from '$lib/components/MarkdownView.svelte';

	let {
		title,
		headers,
		rows
	}: {
		title?: string;
		headers: string[];
		rows: string[][];
	} = $props();

	function cellKind(raw: string): 'yes' | 'no' | 'neutral' | 'text' {
		const trimmed = raw.trim();
		if (/^(?:✅|✓|✔|ja\b|yes\b)/i.test(trimmed)) return 'yes';
		if (/^(?:❌|✗|✘|nein\b|no\b)/i.test(trimmed)) return 'no';
		if (/^(?:—|–|-|n\/a)$/i.test(trimmed)) return 'neutral';
		return 'text';
	}

	function stripLeadingSymbol(raw: string): string {
		return raw
			.trim()
			.replace(/^[✅✓✔❌✗✘]\s*/, '')
			.trim();
	}
</script>

<div class="comparison-plate">
	<div class="comparison-head">
		<span><MarkdownView markdown={title || 'Übersicht'} inline variant="faden" /></span>
		<span>TABELLE · {rows.length} ZEILEN</span>
	</div>

	<div class="comparison-scroll">
		<table class="comparison-table" aria-label={title || 'Vergleichstabelle'}>
			<thead>
				<tr>
					{#each headers as h, ci (`h-${ci}`)}
						<th scope="col">
							<MarkdownView markdown={h} inline variant="faden" />
						</th>
					{/each}
				</tr>
			</thead>
			<tbody>
				{#each rows as row, ri (`r-${ri}`)}
					<tr>
						{#each row as cell, ci (`c-${ri}-${ci}`)}
							{@const kind = cellKind(cell)}
							{@const rest = stripLeadingSymbol(cell)}
							<td>
								{#if kind === 'yes'}
									<span class="cell-mark" role="img" aria-label="Ja">
										<Check size={12} strokeWidth={2.4} />
									</span>
									{#if rest}
										<MarkdownView markdown={rest} inline variant="faden" />
									{/if}
								{:else if kind === 'no'}
									<span class="cell-mark is-no" role="img" aria-label="Nein">
										<X size={12} strokeWidth={2.4} />
									</span>
									{#if rest}
										<MarkdownView markdown={rest} inline variant="faden" />
									{/if}
								{:else if kind === 'neutral'}
									<span class="cell-mark is-no" role="img" aria-label="Nicht zutreffend">
										<Minus size={14} strokeWidth={1.8} />
									</span>
								{:else}
									<MarkdownView markdown={cell} inline variant="faden" />
								{/if}
							</td>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
	<p class="comparison-foot">Tabelle horizontal verschiebbar</p>
</div>
