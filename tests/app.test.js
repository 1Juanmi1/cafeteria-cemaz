import test from 'node:test';
import assert from 'node:assert/strict';
import { createParticipationCode, validateOpinion, getCodeStatus } from '../src/app.js';

test('creates a readable participation code with the expected format', () => {
  const code = createParticipationCode(() => 0.123456);

  assert.match(code, /^CAF-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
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

test('returns only the public status for a participation code', () => {
  assert.equal(getCodeStatus('CAF-AB12-CD34'), 'winner');
  assert.equal(getCodeStatus('CAF-0000-0000'), 'pending');
  assert.equal(getCodeStatus('no-es-un-codigo'), 'invalid');
});
