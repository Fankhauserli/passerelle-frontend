try {
	const pref = localStorage.getItem('passerelle-theme') || 'system';
	const resolved =
		pref === 'system'
			? window.matchMedia('(prefers-color-scheme: dark)').matches
				? 'dark'
				: 'light'
			: pref;
	document.documentElement.dataset.theme = resolved;
} catch {
	document.documentElement.dataset.theme = 'light';
}
