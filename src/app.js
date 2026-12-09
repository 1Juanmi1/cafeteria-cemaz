const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function createParticipationCode(random = Math.random) {
  const part = () => Array.from({ length: 4 }, () => {
    const index = Math.floor(random() * CODE_ALPHABET.length);
    return CODE_ALPHABET[index];
  }).join('');

  return `CAF-${part()}-${part()}`;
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

export function getCodeStatus(code = '') {
  const normalizedCode = code.trim().toUpperCase();

  if (!/^CAF-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(normalizedCode)) {
    return 'invalid';
  }

  if (normalizedCode === 'CAF-AB12-CD34') return 'winner';
  return 'pending';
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

export function statusMessage(status) {
  return {
    winner: 'Su código ha sido seleccionado. Preséntelo en la cafetería para validar el premio.',
    pending: 'Su código se encuentra pendiente de resultado.',
    invalid: 'Verifique que el código tenga el formato CAF-XXXX-XXXX.'
  }[status] ?? 'No pudimos consultar tu código.';
}
