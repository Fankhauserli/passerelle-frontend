import { describe, expect, it } from 'vitest';
import {
	cleanChapterTitle,
	cleanPodcastTitle,
	cleanWikilinkLabel,
	formatChapterEyebrow,
	isSectionEmpty
} from './format';

describe('display formatting helpers (zero raw Obsidian slugs)', () => {
	it('strips leading chapter numbers and underscores', () => {
		expect(cleanChapterTitle('03 Differentialrechnung und Kurvendiskussion')).toEqual({
			number: '03',
			title: 'Differentialrechnung und Kurvendiskussion'
		});
		expect(cleanChapterTitle('05_Vektorgeometrie_im_Raum.md')).toEqual({
			number: '05',
			title: 'Vektorgeometrie im Raum'
		});
		expect(cleanChapterTitle('Einführung')).toEqual({
			number: null,
			title: 'Einführung'
		});
	});

	it('cleans MOC and chapter wikilink labels', () => {
		expect(cleanWikilinkLabel('00 MOC Mathematik')).toBe('Fachübersicht Mathematik');
		expect(cleanWikilinkLabel('00_MOC_Probetests')).toBe('Alle Probetests');
		expect(cleanWikilinkLabel('00_MOC_Grafiken_und_Infografiken')).toBe('Grafiken-Atlas');
		expect(cleanWikilinkLabel('03_Differentialrechnung_und_Kurvendiskussion')).toBe(
			'Differentialrechnung und Kurvendiskussion'
		);
	});

	it('cleans podcast codes and redundant subject prefixes', () => {
		expect(cleanPodcastTitle('EP08_Mathematik_Analysis_Differential_und_Integral')).toEqual({
			code: 'EP08',
			title: 'Analysis Differential und Integral'
		});
		expect(
			cleanPodcastTitle('EP01_Biologie_Zelle_und_Stoffwechsel', 'EP01: Zelle & Stoffwechsel')
		).toEqual({
			code: 'EP01',
			title: 'Zelle & Stoffwechsel'
		});
	});

	it('strips redundant Podcast EPxx prefixes from live podcast titles', () => {
		expect(
			cleanPodcastTitle(
				'EP01_Biologie_Zelle_und_Stoffwechsel',
				'Podcast EP01: Zelle, Osmose, Enzyme, Zellatmung & Photosynthese'
			)
		).toEqual({
			code: 'EP01',
			title: 'Zelle, Osmose, Enzyme, Zellatmung & Photosynthese'
		});
		expect(
			cleanPodcastTitle(
				'EP08_Mathematik_Analysis_Differential_und_Integral',
				'EP08 – Podcast EP08: Analysis – Ableiten & Integrieren'
			)
		).toEqual({
			code: 'EP08',
			title: 'Analysis – Ableiten & Integrieren'
		});
		expect(
			cleanPodcastTitle('EP17_Geschichte', 'Podcast EP17: Kapitel 1: Historische Methodik')
		).toEqual({
			code: 'EP17',
			title: 'Kapitel 1: Historische Methodik'
		});
		// Live audio player regression: raw DB title never reaches the player bar twice.
		expect(
			cleanPodcastTitle(
				'EP01',
				'EP01 Podcast EP01: Zelle, Osmose, Enzyme, Zellatmung & Photosynthese'
			)
		).toEqual({
			code: 'EP01',
			title: 'Zelle, Osmose, Enzyme, Zellatmung & Photosynthese'
		});
		// E2E compatibility titles without the redundant prefix keep working.
		expect(
			cleanPodcastTitle('EP01_Biologie_Zelle_und_Stoffwechsel', 'Biologie: Zelle & Stoffwechsel')
		).toEqual({ code: 'EP01', title: 'Zelle & Stoffwechsel' });
		expect(
			cleanPodcastTitle(
				'EP08_Mathematik_Analysis_Differential_und_Integral',
				'Mathematik: Analysis – Ableiten & Integrieren'
			)
		).toEqual({ code: 'EP08', title: 'Analysis – Ableiten & Integrieren' });
	});

	it('detects empty or horizontal-rule-only sections', () => {
		expect(isSectionEmpty('')).toBe(true);
		expect(isSectionEmpty('   \n---\n   ')).toBe(true);
		expect(isSectionEmpty('# Duplicate Title\n---')).toBe(true);
		expect(isSectionEmpty('Der Differenzenquotient misst die mittlere Änderungsrate.')).toBe(false);
		expect(isSectionEmpty('', 1)).toBe(false);
	});

	it('formats chapter eyebrows cleanly', () => {
		expect(formatChapterEyebrow('Mathematik', 3, '03')).toBe('Kapitel 03 · Mathematik');
		expect(formatChapterEyebrow('Biologie', null, '01')).toBe('Kapitel 01 · Biologie');
	});
});
