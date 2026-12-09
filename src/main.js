import { createParticipationCode, getCodeStatus, getServiceStatus, normalizeLunch, statusMessage, validateOpinion } from './app.js';

const $ = (selector) => document.querySelector(selector);

const BREAKFAST_GROUPS = [
  { title: 'Desayuno típico', items: ['Huevo revuelto', 'Huevo estrellado', 'Frijoles', 'Plátano', 'Chorizo'] },
  { title: 'Panes', items: ['Pan con pasta de pollo', 'Pan con jamón', 'Pan con frijol', 'Pan con huevo', 'Pan con chile'] },
  { title: 'Otras opciones', items: ['Tacos con pollo', 'Tamales', 'Paches', 'Chuchitos', 'Porción de plátano', 'Atol de haba', 'Corazón de trigo', 'Incaparina', 'Arroz en leche', 'Arroz en chocolate'] }
];

const DEFAULT_BREAKFAST = ['Huevo revuelto', 'Frijoles', 'Plátano', 'Pan con pasta de pollo', 'Tacos con pollo', 'Atol de haba'];

function readStorage(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}

function renderLunches() {
  const menu = readStorage('cafeteria-lunches', [
    { name: 'Pollo al horno', special: false },
    { name: 'Carne guisada especial', special: true }
  ]).map(normalizeLunch);
  const grid = $('.lunch-grid');
  if (!grid) return;
  grid.innerHTML = menu.slice(0, 2).map((lunch, index) => `<article class="lunch-card ${index === 0 ? 'featured-lunch' : ''}">${lunch.special ? '<span class="card-tag special-label">Almuerzo especial</span>' : ''}<span class="food-emoji">${index === 0 ? '🍗' : '🥘'}</span><h3>${lunch.name || 'Almuerzo disponible'}</h3><div class="card-footer"><strong>Q${lunch.price}</strong><span>Desde las 11:30</span></div></article>`).join('');
  const special = menu.find((lunch) => lunch.special);
  const notice = $('#special-notice');
  if (notice && special) { notice.hidden = false; notice.textContent = 'Aviso especial: hoy se encuentra disponible un almuerzo especial.'; }
}

function renderBreakfast() {
  const list = $('#breakfast-list');
  const status = $('#breakfast-status');
  if (!list || !status) return;
  if (getServiceStatus(new Date().getDay()) === 'closed') {
    status.textContent = 'No hay servicio de cafetería los domingos.';
    list.innerHTML = '';
    return;
  }
  const selected = readStorage('cafeteria-breakfast', DEFAULT_BREAKFAST);
  list.innerHTML = BREAKFAST_GROUPS.map((group) => {
    const items = group.items.filter((item) => selected.includes(item));
    if (!items.length) return '';
    return `<div class="breakfast-group"><h3>${group.title}</h3><div class="breakfast-items">${items.map((item) => `<span>${item}</span>`).join('')}</div></div>`;
  }).join('');
}

renderLunches();
renderBreakfast();

$('.menu-toggle')?.addEventListener('click', (event) => {
  const button = event.currentTarget;
  const nav = $('.nav');
  const isOpen = nav.classList.toggle('open');
  button.setAttribute('aria-expanded', String(isOpen));
});

document.querySelectorAll('.nav a').forEach((link) => link.addEventListener('click', () => $('.nav')?.classList.remove('open')));

$('#survey-form')?.addEventListener('submit', (event) => {
  event.preventDefault();
  const selected = document.querySelector('input[name="dish"]:checked');
  const message = $('#survey-message');
  if (!selected) {
    message.textContent = 'Seleccione una opción para registrar su voto.';
    message.style.color = '#b5543e';
    return;
  }
  message.textContent = `Su voto por ${selected.value} ha sido registrado.`;
  message.style.color = '#587250';
});

$('#code-form')?.addEventListener('submit', (event) => {
  event.preventDefault();
  const status = getCodeStatus($('#code-input').value);
  const message = $('#code-message');
  message.textContent = statusMessage(status);
  message.style.color = status === 'winner' ? '#d7edc9' : '#f0d6b5';
});

$('#opinion-message')?.addEventListener('input', (event) => {
  $('#character-count').textContent = `${event.currentTarget.value.length} / 500`;
});

$('#opinion-form')?.addEventListener('submit', (event) => {
  event.preventDefault();
  const result = validateOpinion({ message: $('#opinion-message').value, name: $('#opinion-name').value });
  const status = $('#opinion-message-status');
  if (!result.valid) {
    status.textContent = result.error;
    status.style.color = '#b5543e';
    return;
  }
  const code = createParticipationCode();
  status.innerHTML = `Gracias por participar. Su opinión fue recibida de forma privada.<br><strong>Código de participación: ${code}</strong>`;
  status.style.color = '#587250';
  event.currentTarget.reset();
  $('#character-count').textContent = '0 / 500';
});
