const $ = (selector) => document.querySelector(selector);

const BREAKFAST_GROUPS = [
  { title: 'Desayuno típico', items: ['Huevo revuelto', 'Huevo estrellado', 'Frijoles', 'Plátano', 'Chorizo'] },
  { title: 'Panes', items: ['Pan con pasta de pollo', 'Pan con jamón', 'Pan con frijol', 'Pan con huevo', 'Pan con chile'] },
  { title: 'Otras opciones', items: ['Tacos con pollo', 'Tamales', 'Paches', 'Chuchitos', 'Porción de plátano', 'Atol de haba', 'Corazón de trigo', 'Incaparina', 'Arroz en leche', 'Arroz en chocolate'] }
];

const DEMO_CREDENTIALS = { user: 'administrador', password: 'Soyeladmindelacaf??' };
const defaultLunches = [{ name: 'Pollo al horno', special: false }, { name: 'Carne guisada especial', special: true }];
const defaultBreakfast = ['Huevo revuelto', 'Frijoles', 'Plátano', 'Pan con pasta de pollo', 'Tacos con pollo', 'Atol de haba'];

function read(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } }
function write(key, value) { localStorage.setItem(key, JSON.stringify(value)); }

function buildChecklist() {
  $('#breakfast-form').innerHTML = BREAKFAST_GROUPS.map((group) => `<fieldset><legend>${group.title}</legend>${group.items.map((item) => `<label class="check-row"><input type="checkbox" value="${item}" /> ${item}</label>`).join('')}</fieldset>`).join('');
  const selected = read('cafeteria-breakfast', defaultBreakfast);
  $('#breakfast-form').querySelectorAll('input').forEach((input) => { input.checked = selected.includes(input.value); });
}

function loadLunches() {
  const lunches = read('cafeteria-lunches', defaultLunches);
  $('#lunch-one').value = lunches[0]?.name ?? '';
  $('#lunch-two').value = lunches[1]?.name ?? '';
  $('#lunch-two-special').checked = Boolean(lunches[1]?.special);
}

$('#login-form')?.addEventListener('submit', (event) => {
  event.preventDefault();
  const user = $('#admin-user').value.trim();
  const password = $('#admin-password').value;
  if (user !== DEMO_CREDENTIALS.user || password !== DEMO_CREDENTIALS.password) {
    $('#login-message').textContent = 'Las credenciales no son válidas.';
    return;
  }
  sessionStorage.setItem('cafeteria-admin-demo', 'true');
  $('#admin-login').hidden = true;
  $('#admin-dashboard').hidden = false;
  buildChecklist();
  loadLunches();
});

$('#logout-button')?.addEventListener('click', () => {
  sessionStorage.removeItem('cafeteria-admin-demo');
  window.location.reload();
});

$('#lunch-form')?.addEventListener('submit', (event) => {
  event.preventDefault();
  write('cafeteria-lunches', [
    { name: $('#lunch-one').value.trim(), special: false },
    { name: $('#lunch-two').value.trim(), special: $('#lunch-two-special').checked }
  ]);
  $('#lunch-message').textContent = 'Los almuerzos fueron preparados para publicación.';
});

$('#publish-breakfast')?.addEventListener('click', () => {
  const selected = [...$('#breakfast-form').querySelectorAll('input:checked')].map((input) => input.value);
  write('cafeteria-breakfast', selected);
  $('#breakfast-message').textContent = 'La selección de desayunos fue guardada.';
});

$('#notice-form')?.addEventListener('submit', (event) => {
  event.preventDefault();
  write('cafeteria-notice', { title: $('#notice-title').value.trim(), body: $('#notice-body').value.trim() });
  $('#notice-message').textContent = 'El comunicado fue preparado para publicación.';
});
