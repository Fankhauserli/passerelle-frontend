import { describe, expect, it } from 'vitest';
import { unwrapList } from './endpoints';
import { resolveApiUrl } from '$lib/config';

describe('API envelope unwrapping & URL safety', () => {
	it('unwraps all Rust backend list envelopes cleanly', () => {
		expect(
			unwrapList<{ slug: string }>({ subjects: [{ slug: 'mathematik' }] }, 'subjects')
		).toEqual([{ slug: 'mathematik' }]);
		expect(unwrapList<{ slug: string }>({ episodes: [{ slug: 'EP01' }] }, 'episodes')).toEqual([
			{ slug: 'EP01' }
		]);
		expect(unwrapList<{ slug: string }>({ probetests: [{ slug: '01' }] }, 'probetests')).toEqual([
			{ slug: '01' }
		]);
		expect(unwrapList<{ id: string }>({ entries: [{ id: 'f1' }] }, 'entries')).toEqual([
			{ id: 'f1' }
		]);
		expect(unwrapList<{ id: string }>({ books: [{ id: 'b1' }] }, 'books')).toEqual([{ id: 'b1' }]);
		expect(unwrapList<{ id: string }>({ reviews: [{ id: 'r1' }] }, 'reviews')).toEqual([
			{ id: 'r1' }
		]);
		expect(unwrapList<{ id: string }>({ cards: [{ id: 'c1' }] }, 'cards')).toEqual([{ id: 'c1' }]);
		expect(unwrapList<{ id: string }>({ milestones: [{ id: 'm1' }] }, 'milestones')).toEqual([
			{ id: 'm1' }
		]);
		expect(
			unwrapList<{ filename: string }>({ diagrams: [{ filename: 'a.png' }] }, 'diagrams')
		).toEqual([{ filename: 'a.png' }]);
	});

	it('accepts bare arrays and safely returns empty array on unexpected shapes', () => {
		expect(unwrapList<number>([1, 2], 'items')).toEqual([1, 2]);
		expect(unwrapList<number>(null, 'items')).toEqual([]);
		expect(unwrapList<number>({ wrong: [1] }, 'items')).toEqual([]);
	});

	it('rejects file://, javascript:, and data: schemes in resolveApiUrl', () => {
		expect(resolveApiUrl('file:///etc/passwd')).toBe('');
		expect(resolveApiUrl('javascript:alert(1)')).toBe('');
		expect(resolveApiUrl('data:text/html,hi')).toBe('');
		expect(resolveApiUrl('')).toBe('');
		expect(resolveApiUrl('/api/media/audio/EP01.mp3')).toBe('/api/media/audio/EP01.mp3');
		expect(resolveApiUrl('https://passerelle.voyagera.ch/api/me')).toBe(
			'https://passerelle.voyagera.ch/api/me'
		);
	});
});
