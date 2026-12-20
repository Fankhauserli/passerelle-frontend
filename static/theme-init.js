try {
	const pref = localStorage.getItem('passerelle-theme') || 'system';
	const dark =
		pref === 'dark' ||
		(pref === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
	const resolved = pref === 'light' || pref === 'dark' ? pref : dark ? 'dark' : 'light';
	document.documentElement.dataset.theme = resolved;
	const chrome = dark ? '#08110F' : '#E5ECE7';
	document
		.querySelectorAll('meta[name="theme-color"]')
		.forEach((meta) => meta.setAttribute('content', chrome));
} catch {
	document.documentElement.dataset.theme = 'light';
}
