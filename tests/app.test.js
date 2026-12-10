import test from 'node:test';
import assert from 'node:assert/strict';
import { choosePrizeWinner, createParticipationCode, escapeHtml, getBreakfastDisplayState, getPrizeRoundActions, validateOpinion, validatePrizeName, getCodeStatus, normalizeLunch, getServiceStatus, statusMessage } from '../src/app.js';

test('creates a readable participation code with the expected format', () => {
  const code = createParticipationCode(() => 0.123456);

  assert.match(code, /^CAF-[A-HJ-NP-Z2-9]{6}-[A-HJ-NP-Z2-9]{6}$/);
});

test('rejects an empty opinion and accepts an optional name', () => {
  assert.deepEqual(validateOpinion({ message: '', name: '' }), {
    valid: false,
    error: 'Ingrese una opinión o sugerencia antes de enviarla.'
  });

  assert.deepEqual(validateOpinion({ message: 'Más opciones vegetarianas', name: '' }), {
    valid: true,
    message: 'Más opciones vegetarianas',
    name: ''
  });
});

test('rejects malformed participation codes and identifies legacy codes', () => {
  assert.equal(getCodeStatus('no-es-un-codigo'), 'invalid');
  assert.equal(getCodeStatus('CAF-AB12-CD34'), 'legacy');
});

test('returns not found when a new-format code has no entry', () => {
  assert.equal(getCodeStatus('CAF-AAAAAA-BBBBBB'), 'not-found');
});

test('reports pending and previous-round participation statuses', () => {
  const entry = { roundId: 'round-1' };
  assert.equal(getCodeStatus('CAF-AAAAAA-BBBBBB', entry, { status: 'open' }), 'pending');
  assert.equal(getCodeStatus('CAF-AAAAAA-BBBBBB', entry, null), 'previous');
});

test('reports winner, claimed, and non-winning draw statuses', () => {
  const code = 'CAF-AAAAAA-BBBBBB';
  const entry = { roundId: 'round-1' };
  assert.equal(getCodeStatus(code, entry, { status: 'drawn', winnerCode: code, winnerClaimed: false }), 'winner');
  assert.equal(getCodeStatus(code, entry, { status: 'drawn', winnerCode: code, winnerClaimed: true }), 'claimed');
  assert.equal(getCodeStatus(code, entry, { status: 'drawn', winnerCode: 'CAF-CCCCCC-DDDDDD' }), 'not-selected');
});

test('provides a clear public message for every prize lookup result', () => {
  assert.match(statusMessage('legacy'), /nueva actividad/i);
  assert.match(statusMessage('not-found'), /no encontramos/i);
  assert.match(statusMessage('winner'), /seleccionado/i);
  assert.match(statusMessage('claimed'), /entregado/i);
  assert.match(statusMessage('not-selected'), /no fue seleccionado/i);
  assert.match(statusMessage('previous'), /actividad anterior/i);
  assert.match(statusMessage('pending'), /pendiente/i);
});

test('offers only actions that match the prize round state', () => {
  assert.deepEqual(getPrizeRoundActions({ round: { id: 'r1', status: 'open' }, activeRoundId: 'r1' }), ['close']);
  assert.deepEqual(getPrizeRoundActions({ round: { id: 'r1', status: 'open' }, activeRoundId: null }), []);
  assert.deepEqual(getPrizeRoundActions({ round: { id: 'r1', status: 'closed' }, activeRoundId: null }), ['draw']);
  assert.deepEqual(getPrizeRoundActions({ round: { id: 'r1', status: 'drawn', winnerClaimed: false }, activeRoundId: null }), ['claim']);
  assert.deepEqual(getPrizeRoundActions({ round: { id: 'r1', status: 'drawn', winnerClaimed: true }, activeRoundId: null }), []);
});

test('selects one prize winner and returns none when there are no entries', () => {
  const entries = [{ code: 'CAF-AAAAAA-BBBBBB' }, { code: 'CAF-CCCCCC-DDDDDD' }];
  assert.equal(choosePrizeWinner([], () => 0), null);
  assert.equal(choosePrizeWinner(entries, (size) => size - 1), entries[1]);
});

test('requires a non-blank prize name and trims surrounding whitespace', () => {
  assert.deepEqual(validatePrizeName('  '), { valid: false, error: 'Ingrese el nombre del premio.' });
  assert.deepEqual(validatePrizeName('  Almuerzo gratis  '), { valid: true, name: 'Almuerzo gratis' });
});

test('escapes user-provided HTML before rendering it in the admin panel', () => {
  assert.equal(escapeHtml('<img src=x onerror="x">&\''), '&lt;img src=x onerror=&quot;x&quot;&gt;&amp;&#039;');
});

test('applies only the special lunch price when the special flag is enabled', () => {
  assert.deepEqual(normalizeLunch({ name: 'Pollo al horno', special: false }), {
    name: 'Pollo al horno',
    price: 20,
    special: false
  });
  assert.deepEqual(normalizeLunch({ name: 'Almuerzo especial', special: true }), {
    name: 'Almuerzo especial',
    price: 25,
    special: true
  });
});

test('marks Sunday as closed and other days as open', () => {
  assert.equal(getServiceStatus(0), 'closed');
  assert.equal(getServiceStatus(1), 'open');
  assert.equal(getServiceStatus(6), 'open');
});

test('shows Sunday closure before checking the breakfast publication', () => {
  assert.equal(getBreakfastDisplayState({ isSunday: true, publication: null }), 'closed');
});

test('shows a load error instead of a fallback menu when breakfast cannot be read', () => {
  assert.equal(getBreakfastDisplayState({ readError: true, publication: null }), 'error');
});

test('distinguishes a missing breakfast publication from an empty one', () => {
  assert.equal(getBreakfastDisplayState({ publication: null }), 'unpublished');
  assert.equal(getBreakfastDisplayState({ publication: { selectedNames: [] } }), 'empty');
});

test('uses the published breakfast selection only when it contains products', () => {
  assert.equal(getBreakfastDisplayState({ publication: { selectedNames: ['Tamales'] } }), 'published');
});
