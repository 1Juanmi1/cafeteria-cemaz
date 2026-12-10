import { createParticipationCode, getCodeStatus, getServiceStatus, normalizeLunch, statusMessage, validateOpinion } from './app.js';
import { addDoc, collection, db, doc, getDoc, getDocs, limit, query, serverTimestamp, where } from './firebase.js';

const $ = (selector) => document.querySelector(selector);
const FALLBACK_BREAKFAST = ['Huevo revuelto', 'Frijoles', 'Plátano', 'Pan con pasta de pollo', 'Tacos con pollo', 'Atol de haba'];
const FALLBACK_LUNCHES = [{ name: 'Pollo al horno', special: false }, { name: 'Carne guisada especial', special: true }];
const FALLBACK_PRODUCTS = [
  { name: 'Huevo revuelto', category: 'Desayuno típico' }, { name: 'Huevo estrellado', category: 'Desayuno típico' },
  { name: 'Frijoles', category: 'Desayuno típico' }, { name: 'Plátano', category: 'Desayuno típico' }, { name: 'Chorizo', category: 'Desayuno típico' },
  { name: 'Pan con pasta de pollo', category: 'Panes' }, { name: 'Pan con jamón', category: 'Panes' }, { name: 'Pan con frijol', category: 'Panes' },
  { name: 'Pan con huevo', category: 'Panes' }, { name: 'Pan con chile', category: 'Panes' }, { name: 'Tacos con pollo', category: 'Otras opciones' },
  { name: 'Tamales', category: 'Otras opciones' }, { name: 'Paches', category: 'Otras opciones' }, { name: 'Chuchitos', category: 'Otras opciones' },
  { name: 'Porción de plátano', category: 'Otras opciones' }, { name: 'Atol de haba', category: 'Otras opciones' }, { name: 'Corazón de trigo', category: 'Otras opciones' },
  { name: 'Incaparina', category: 'Otras opciones' }, { name: 'Arroz en leche', category: 'Otras opciones' }, { name: 'Arroz en chocolate', category: 'Otras opciones' }
];
let activeSurvey = null;

async function readPublicDoc(collectionName) {
  try {
    const snapshot = await getDoc(doc(db, collectionName, 'current'));
    return snapshot.exists() ? snapshot.data() : null;
  } catch (error) {
    console.warn(`No se pudo leer ${collectionName} desde Firebase`, error);
    return null;
  }
}

async function readBreakfastProducts() {
  try {
    const snapshot = await getDocs(query(collection(db, 'breakfastProducts'), where('active', '==', true)));
    const products = snapshot.docs.map((item) => item.data()).sort((a, b) => a.name.localeCompare(b.name));
    return products.length ? products : FALLBACK_PRODUCTS;
  } catch (error) {
    console.warn('No se pudieron leer los productos de desayuno', error);
    return FALLBACK_PRODUCTS;
  }
}

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[character]));
}

async function readCommunications() {
  try {
    const snapshot = await getDocs(query(collection(db, 'communications'), where('active', '==', true), limit(10)));
    return snapshot.docs.map((item) => item.data()).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  } catch (error) {
    console.warn('No se pudieron leer los comunicados', error);
    return [];
  }
}

function renderCommunications(items) {
  const grid = $('.updates-grid');
  if (!grid || !items.length) return;
  grid.innerHTML = items.slice(0, 3).map((item, index) => `<article class="update-card ${index % 2 ? 'green-card' : 'warm-card'}"><span class="update-icon">${index % 2 ? '✦' : '📣'}</span><small>Comunicado de la cafetería</small><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.content)}</p><a href="#opinion">Enviar sugerencia →</a></article>`).join('');
}

function renderSurvey(survey) {
  if (!survey?.question || !Array.isArray(survey.options)) return;
  activeSurvey = survey;
  const panel = $('#encuestas');
  const heading = panel?.querySelector('h2');
  const description = panel?.querySelector('.survey-panel > p');
  const form = $('#survey-form');
  if (heading) heading.textContent = survey.question;
  if (description) description.textContent = 'Seleccione una opción para registrar su preferencia. La opción más votada será tomada en cuenta para la planificación del menú.';
  if (form) form.innerHTML = `${survey.options.map((option) => `<label><input type="radio" name="dish" value="${escapeHtml(option)}" /> <span>${escapeHtml(option)}</span><b>♡</b></label>`).join('')}<button class="button button-dark" type="submit">Enviar mi voto <span>→</span></button><p class="form-message" id="survey-message" role="status"></p>`;
}

function renderVisibility(settings) {
  const surveyPanel = $('#encuestas');
  const surveyForm = $('#survey-form');
  if (settings?.surveyActive === false) {
    if (surveyPanel?.querySelector('h2')) surveyPanel.querySelector('h2').textContent = 'Encuesta próximamente';
    if (surveyPanel?.querySelector('.survey-panel > p')) surveyPanel.querySelector('.survey-panel > p').textContent = 'La próxima encuesta estará disponible próximamente.';
    if (surveyForm) { surveyForm.innerHTML = '<p class="form-message">Próximamente</p>'; surveyForm.hidden = false; }
  }
  const prizePanel = $('#codigo');
  const prizeForm = $('#code-form');
  if (settings?.prizeActive === false) {
    if (prizePanel?.querySelector('h2')) prizePanel.querySelector('h2').textContent = 'Participación próximamente';
    if (prizePanel?.querySelector('p')) prizePanel.querySelector('p').textContent = 'La próxima actividad con premio estará disponible próximamente.';
    if (prizeForm) prizeForm.hidden = true;
  }
}

function renderLunches(menu = FALLBACK_LUNCHES) {
  const grid = $('.lunch-grid');
  const normalized = menu.slice(0, 2).map(normalizeLunch);
  if (!grid) return;
  grid.innerHTML = normalized.map((lunch, index) => `<article class="lunch-card ${index === 0 ? 'featured-lunch' : ''}">${lunch.special ? '<span class="card-tag special-label">Almuerzo especial</span>' : ''}<span class="food-emoji">${lunch.icon || (index === 0 ? '🍗' : '🥘')}</span><h3>${lunch.name || 'Almuerzo disponible'}</h3><div class="card-footer"><strong>Q${lunch.price}</strong><span>Desde las 11:30</span></div></article>`).join('');
  const notice = $('#special-notice');
  const special = normalized.find((lunch) => lunch.special);
  if (notice) {
    notice.hidden = !special;
    notice.textContent = special ? 'Aviso especial: hoy se encuentra disponible un almuerzo especial.' : '';
  }
}

function renderBreakfast(products, selectedNames) {
  const list = $('#breakfast-list');
  const status = $('#breakfast-status');
  if (!list || !status) return;
  if (getServiceStatus(new Date().getDay()) === 'closed') {
    status.textContent = 'No hay servicio de cafetería los domingos.';
    list.innerHTML = '';
    return;
  }
  const selected = selectedNames?.length ? selectedNames : FALLBACK_BREAKFAST;
  const catalogByName = new Map(products.map((product) => [product.name, product]));
  const groups = selected.map((name) => ({
    name,
    category: catalogByName.get(name)?.category || 'Otras opciones'
  })).reduce((result, product) => {
    result[product.category] ??= [];
    result[product.category].push(product.name);
    return result;
  }, {});
  list.innerHTML = Object.entries(groups).map(([title, items]) => `<div class="breakfast-group"><h3>${escapeHtml(title)}</h3><div class="breakfast-items">${items.map((item) => `<span>${escapeHtml(item)}</span>`).join('')}</div></div>`).join('');
  status.textContent = 'Consulte las opciones disponibles para el día de hoy.';
}

async function loadPublicContent() {
  const lunches = await readPublicDoc('dailyLunches');
  const breakfast = await readPublicDoc('dailyBreakfast');
  const products = await readBreakfastProducts();
  const communications = await readCommunications();
  const survey = await readPublicDoc('surveys');
  const settings = await readPublicDoc('siteSettings');
  renderLunches(lunches?.lunches || FALLBACK_LUNCHES);
  renderBreakfast(products, breakfast?.selectedNames);
  renderCommunications(communications);
  renderSurvey(survey);
  renderVisibility(settings);
}

loadPublicContent();

$('.menu-toggle')?.addEventListener('click', (event) => {
  const button = event.currentTarget;
  const nav = $('.nav');
  const isOpen = nav.classList.toggle('open');
  button.setAttribute('aria-expanded', String(isOpen));
});
document.querySelectorAll('.nav a').forEach((link) => link.addEventListener('click', () => $('.nav')?.classList.remove('open')));

$('#survey-form')?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const selected = document.querySelector('input[name="dish"]:checked');
  const message = $('#survey-message');
  if (!selected) { message.textContent = 'Seleccione una opción para registrar su voto.'; message.style.color = '#b5543e'; return; }
  try {
    await addDoc(collection(db, 'votes'), { option: selected.value, surveyId: activeSurvey ? 'current' : null, createdAt: serverTimestamp() });
    message.textContent = `Su voto por ${selected.value} ha sido registrado.`;
    message.style.color = '#587250';
  } catch { message.textContent = 'No fue posible registrar el voto. Inténtelo nuevamente.'; message.style.color = '#b5543e'; }
});

$('#code-form')?.addEventListener('submit', (event) => {
  event.preventDefault();
  const status = getCodeStatus($('#code-input').value);
  const message = $('#code-message');
  message.textContent = statusMessage(status);
  message.style.color = status === 'winner' ? '#d7edc9' : '#f0d6b5';
});

$('#opinion-message')?.addEventListener('input', (event) => { $('#character-count').textContent = `${event.currentTarget.value.length} / 500`; });

$('#opinion-form')?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const result = validateOpinion({ message: $('#opinion-message').value, name: $('#opinion-name').value });
  const status = $('#opinion-message-status');
  if (!result.valid) { status.textContent = result.error; status.style.color = '#b5543e'; return; }
  try {
    const code = createParticipationCode();
    await addDoc(collection(db, 'opinions'), { text: result.message, optionalName: result.name || null, participationCode: code, createdAt: serverTimestamp(), status: 'new' });
    status.innerHTML = `Gracias por participar. Su opinión fue recibida de forma privada.<br><strong>Código de participación: ${code}</strong>`;
    status.style.color = '#587250';
    form.reset();
    $('#character-count').textContent = '0 / 500';
  } catch { status.textContent = 'No fue posible enviar la opinión. Inténtelo nuevamente.'; status.style.color = '#b5543e'; }
});

