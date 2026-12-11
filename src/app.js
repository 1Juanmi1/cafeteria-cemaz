const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function formatFirebaseError(error) {
  const code = typeof error?.code === 'string' ? error.code : '';
  const message = typeof error?.message === 'string' && error.message.trim()
    ? error.message
    : error == null ? 'Error desconocido' : String(error);
  return code ? `Firebase [${code}]: ${message}` : message;
}

export function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[character]));
}

function secureRandomUnit() {
  if (!globalThis.crypto?.getRandomValues) {
    throw new Error('El navegador no ofrece un generador seguro para códigos de participación.');
  }
  const value = new Uint32Array(1);
  globalThis.crypto.getRandomValues(value);
  return value[0] / 0x100000000;
}

export function createParticipationCode(random = secureRandomUnit) {
  const part = () => Array.from({ length: 6 }, () => {
    const index = Math.floor(random() * CODE_ALPHABET.length);
    return CODE_ALPHABET[index];
  }).join('');

  return `CAF-${part()}-${part()}`;
}

function getTimestampParts(value) {
  if (Number.isFinite(value?.seconds)) {
    return [value.seconds, Number.isFinite(value.nanoseconds) ? value.nanoseconds : 0];
  }
  const milliseconds = value instanceof Date
    ? value.getTime()
    : typeof value?.toMillis === 'function' ? value.toMillis() : NaN;
  if (!Number.isFinite(milliseconds)) return [0, 0];
  const seconds = Math.floor(milliseconds / 1000);
  return [seconds, (milliseconds - seconds * 1000) * 1_000_000];
}

export function sortPrizeEntries(entries) {
  return [...entries].sort((first, second) => {
    const [firstSeconds, firstNanoseconds] = getTimestampParts(first.createdAt);
    const [secondSeconds, secondNanoseconds] = getTimestampParts(second.createdAt);
    return firstSeconds - secondSeconds
      || firstNanoseconds - secondNanoseconds
      || (first.code < second.code ? -1 : first.code > second.code ? 1 : 0);
  });
}

export function getOpenPrizeRoundId(settings, roundId, round) {
  return typeof roundId === 'string'
    && roundId
    && settings?.activeRoundId === roundId
    && round?.status === 'open'
    ? roundId
    : null;
}

export function getPrizeEntryAtPosition(entries, position) {
  if (!entries.length) {
    throw new Error('No hay participaciones para seleccionar un ganador.');
  }
  if (!Number.isInteger(position) || position < 1 || position > entries.length) {
    throw new RangeError(`Elija un número entero entre 1 y ${entries.length}.`);
  }
  return entries[position - 1];
}

export function getPrizeRoundActions({ round, activeRoundId = null } = {}) {
  if (!round) return [];
  if (round.status === 'open' && activeRoundId === round.id) return ['close'];
  if (round.status === 'closed') return ['select-winner'];
  if (round.status === 'drawn' && round.winnerClaimed !== true) return ['claim'];
  return [];
}

export function validateOpinion({ message = '', name = '' }) {
  const normalizedMessage = message.trim();
  const normalizedName = name.trim();

  if (!normalizedMessage) {
    return { valid: false, error: 'Ingrese una opinión o sugerencia antes de enviarla.' };
  }

  if (normalizedMessage.length > 500) {
    return { valid: false, error: 'La opinión debe tener máximo 500 caracteres.' };
  }

  return { valid: true, message: normalizedMessage, name: normalizedName };
}

export function validatePrizeName(name = '') {
  const normalizedName = name.trim();
  return normalizedName
    ? { valid: true, name: normalizedName }
    : { valid: false, error: 'Ingrese el nombre del premio.' };
}

export function getCodeStatus(code = '', entry = null, round = null) {
  const normalizedCode = code.trim().toUpperCase();

  if (/^CAF-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(normalizedCode)) return 'legacy';
  if (!new RegExp(`^CAF-[${CODE_ALPHABET}]{6}-[${CODE_ALPHABET}]{6}$`).test(normalizedCode)) {
    return 'invalid';
  }

  if (!entry) return 'not-found';
  if (!round) return 'previous';
  if (round.status === 'drawn') {
    if (round.winnerCode !== normalizedCode) return 'not-selected';
    return round.winnerClaimed ? 'claimed' : 'winner';
  }
  return ['open', 'closed'].includes(round.status) ? 'pending' : 'previous';
}

export function normalizeLunch({ name = '', special = false, icon = '' }) {
  const lunch = {
    name: name.trim(),
    price: special ? 25 : 20,
    special: Boolean(special)
  };
  if (icon) lunch.icon = icon;
  return lunch;
}

export function getServiceStatus(dayOfWeek = new Date().getDay()) {
  return dayOfWeek === 0 ? 'closed' : 'open';
}

export function getBreakfastDisplayState({ isSunday = false, readError = false, publication = null } = {}) {
  if (isSunday) return 'closed';
  if (readError || (publication && !Array.isArray(publication.selectedNames))) return 'error';
  if (!publication) return 'unpublished';
  return publication.selectedNames.length ? 'published' : 'empty';
}

export function statusMessage(status) {
  return {
    winner: '¡Felicidades! Su código fue seleccionado. Preséntelo en la cafetería para reclamar su premio.',
    claimed: 'Este premio ya fue entregado.',
    'not-selected': 'Su código no fue seleccionado en esta actividad.',
    pending: 'Su participación está registrada; el resultado está pendiente.',
    previous: 'Este código pertenece a una actividad anterior.',
    legacy: 'Este código se emitió antes de la nueva actividad y no participa en el sorteo actual.',
    'not-found': 'No encontramos ese código en la nueva actividad.',
    invalid: 'Verifique que el código tenga el formato CAF-XXXXXX-XXXXXX.'
  }[status] ?? 'No pudimos consultar tu código.';
}
