import { describe, expect, it } from 'vitest';
import { cleanSearchTitle, parseTranscriptSnippetNote } from './snippet';

describe('cleanSearchTitle', () => {
	it('strips paired bold, italic, and nested emphasis markers', () => {
		expect(cleanSearchTitle('**Photosynthese**')).toBe('Photosynthese');
		expect(cleanSearchTitle('__Photosynthese__')).toBe('Photosynthese');
		expect(cleanSearchTitle('*Photosynthese*')).toBe('Photosynthese');
		expect(cleanSearchTitle('_Photosynthese_')).toBe('Photosynthese');
		expect(cleanSearchTitle('***Fett und kursiv***')).toBe('Fett und kursiv');
		expect(cleanSearchTitle('**_Zelle_**')).toBe('Zelle');
		expect(cleanSearchTitle('Die **Kettenregel** und *Ableitung*')).toBe(
			'Die Kettenregel und Ableitung'
		);
	});

	it('strips standalone or unbalanced emphasis markers', () => {
		expect(cleanSearchTitle('*Photosynthese')).toBe('Photosynthese');
		expect(cleanSearchTitle('Photosynthese**')).toBe('Photosynthese');
		expect(cleanSearchTitle('_Photosynthese')).toBe('Photosynthese');
		expect(cleanSearchTitle('Photosynthese_')).toBe('Photosynthese');
		expect(cleanSearchTitle('Photosynthese *')).toBe('Photosynthese');
		expect(cleanSearchTitle('A _ B')).toBe('A B');
	});

	it('strips inline code backticks and leading heading/quote markers', () => {
		expect(cleanSearchTitle('`Photosynthese`')).toBe('Photosynthese');
		expect(cleanSearchTitle('Die `Zelle` im `Licht`')).toBe('Die Zelle im Licht');
		expect(cleanSearchTitle('## Photosynthese')).toBe('Photosynthese');
		expect(cleanSearchTitle('### **Photosynthese**')).toBe('Photosynthese');
		expect(cleanSearchTitle('> Zitat zur Photosynthese')).toBe('Zitat zur Photosynthese');
		expect(cleanSearchTitle('> ## Photosynthese')).toBe('Photosynthese');
	});

	it('collapses whitespace and newlines', () => {
		expect(cleanSearchTitle('  Photosynthese\n\n  und   Zellatmung  ')).toBe(
			'Photosynthese und Zellatmung'
		);
	});

	it('preserves underscores inside identifiers and handles empty input', () => {
		expect(cleanSearchTitle('EP01_Biologie_Zelle')).toBe('EP01_Biologie_Zelle');
		expect(cleanSearchTitle('')).toBe('');
		expect(cleanSearchTitle(null)).toBe('');
		expect(cleanSearchTitle(undefined)).toBe('');
	});
});

describe('parseTranscriptSnippetNote', () => {
	it('leaves clean snippets untouched', () => {
		expect(parseTranscriptSnippetNote('Die <mark>Photosynthese</mark> liefert Glukose.')).toEqual({
			snippet: 'Die <mark>Photosynthese</mark> liefert Glukose.',
			count: null
		});
	});

	it('extracts the legacy trailing hit note and strips it from the snippet', () => {
		expect(
			parseTranscriptSnippetNote(
				'Die <mark>Photosynthese</mark> liefert Glukose. · 3 Treffer in dieser Folge'
			)
		).toEqual({
			snippet: 'Die <mark>Photosynthese</mark> liefert Glukose.',
			count: 3
		});
		expect(parseTranscriptSnippetNote('2 Treffer in dieser Folge')).toEqual({
			snippet: '',
			count: 2
		});
	});

	it('handles missing or malformed notes gracefully', () => {
		expect(parseTranscriptSnippetNote('')).toEqual({ snippet: '', count: null });
		expect(parseTranscriptSnippetNote(null)).toEqual({ snippet: '', count: null });
		expect(parseTranscriptSnippetNote('Text mit 0 Treffer in dieser Folge')).toEqual({
			snippet: 'Text mit 0 Treffer in dieser Folge',
			count: null
		});
		expect(parseTranscriptSnippetNote('Ein Treffer in dieser Folge bleibt Text')).toEqual({
			snippet: 'Ein Treffer in dieser Folge bleibt Text',
			count: null
		});
	});
});
