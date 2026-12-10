import { createParticipationCode, escapeHtml, getBreakfastDisplayState, getCodeStatus, getServiceStatus, normalizeLunch, statusMessage, validateOpinion } from './app.js';
import { addDoc, collection, db, doc, getDoc, getDocs, limit, query, runTransaction, serverTimestamp, where } from './firebase.js';

const $ = (selector) => document.querySelector(selector);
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

async function readBreakfastPublication() {
  try {
    const snapshot = await getDoc(doc(db, 'dailyBreakfast', 'current'));
    return { publication: snapshot.exists() ? snapshot.data() : null, readError: false };
  } catch (error) {
    console.warn('No se pudo leer la publicación de desayunos desde Firebase', error);
    return { publication: null, readError: true };
  }
}

async function readPrizeState() {
  try {
    const settingsSnapshot = await getDoc(doc(db, 'prizeSettings', 'current'));
    if (!settingsSnapshot.exists()) return { settings: null, round: null, readError: false };

    const settings = settingsSnapshot.data();
    const roundId = settings.activeRoundId || settings.latestRoundId;
    if (typeof roundId !== 'string' || !roundId) return { settings, round: null, readError: false };

    const roundSnapshot = await getDoc(doc(db, 'prizeRounds', roundId));
    if (!roundSnapshot.exists()) return { settings, round: null, readError: true };
    return { settings, round: roundSnapshot.data(), readError: false };
  } catch (error) {
    console.warn('No se pudo leer el estado de premios desde Firebase', error);
    return { settings: null, round: null, readError: true };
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
}

function renderPrizeActivity({ settings, round, readError }) {
  const panel = $('#codigo');
  const heading = panel?.querySelector('h2');
  const description = panel?.querySelector('p');
  if (!heading || !description) return;

  if (readError) {
    heading.textContent = 'No se pudo consultar la actividad';
    description.textContent = 'Inténtelo de nuevo más tarde. Puede consultar un código mientras el servicio esté disponible.';
    return;
  }

  if (settings?.activeRoundId && round?.status === 'open') {
    heading.textContent = `Participe por ${round.prizeName}`;
    description.textContent = 'Envíe su opinión durante esta actividad para recibir un código de participación.';
  } else if (round?.status === 'closed') {
    heading.textContent = 'Sorteo pendiente';
    description.textContent = `La actividad por ${round.prizeName} está cerrada. Consulte aquí su código cuando se anuncie el resultado.`;
  } else if (round?.status === 'drawn') {
    heading.textContent = 'Resultado del sorteo';
    description.textContent = `El sorteo de ${round.prizeName} ya se realizó. Consulte su código para conocer el resultado.`;
  } else {
    heading.textContent = 'Participación próximamente';
    description.textContent = 'No hay una actividad de premios abierta. Puede consultar códigos de actividades anteriores.';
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

function renderBreakfast(products, publication, readError = false) {
  const list = $('#breakfast-list');
  const status = $('#breakfast-status');
  if (!list || !status) return;
  const displayState = getBreakfastDisplayState({
    isSunday: getServiceStatus(new Date().getDay()) === 'closed',
    readError,
    publication
  });
  if (displayState !== 'published') {
    list.innerHTML = '';
    status.textContent = {
      closed: 'No hay servicio de cafetería los domingos.',
      error: 'No se pudieron cargar los desayunos. Inténtelo de nuevo más tarde.',
      unpublished: 'Los desayunos de hoy todavía no se han publicado.',
      empty: 'Hoy no hay productos de desayuno publicados.'
    }[displayState];
    return;
  }
  const selected = publication.selectedNames;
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
  const [lunches, breakfast, products, communications, survey, settings, prize] = await Promise.all([
    readPublicDoc('dailyLunches'),
    readBreakfastPublication(),
    readBreakfastProducts(),
    readCommunications(),
    readPublicDoc('surveys'),
    readPublicDoc('siteSettings'),
    readPrizeState()
  ]);
  renderLunches(lunches?.lunches || FALLBACK_LUNCHES);
  renderBreakfast(products, breakfast.publication, breakfast.readError);
  renderCommunications(communications);
  renderSurvey(survey);
  renderVisibility(settings);
  renderPrizeActivity(prize);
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

$('#code-form')?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const code = $('#code-input').value.trim().toUpperCase();
  let status = getCodeStatus(code);
  if (!['invalid', 'legacy'].includes(status)) {
    try {
      const entrySnapshot = await getDoc(doc(db, 'prizeEntries', code));
      if (!entrySnapshot.exists()) {
        status = 'not-found';
      } else {
        const entry = entrySnapshot.data();
        const roundSnapshot = await getDoc(doc(db, 'prizeRounds', entry.roundId));
        status = getCodeStatus(code, entry, roundSnapshot.exists() ? roundSnapshot.data() : null);
      }
    } catch (error) {
      console.error('No se pudo consultar el código de participación', error);
      status = 'unavailable';
    }
  }
  const message = $('#code-message');
  message.textContent = status === 'unavailable'
    ? 'No se pudo consultar el código. Inténtelo nuevamente más tarde.'
    : statusMessage(status);
  message.style.color = ['winner', 'claimed'].includes(status) ? '#d7edc9' : '#f0d6b5';
});

$('#opinion-message')?.addEventListener('input', (event) => { $('#character-count').textContent = `${event.currentTarget.value.length} / 500`; });

$('#opinion-form')?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const result = validateOpinion({ message: $('#opinion-message').value, name: $('#opinion-name').value });
  const status = $('#opinion-message-status');
  if (!result.valid) { status.textContent = result.error; status.style.color = '#b5543e'; return; }
  try {
    const opinionReference = doc(collection(db, 'opinions'));
    const code = await runTransaction(db, async (transaction) => {
      const settingsReference = doc(db, 'prizeSettings', 'current');
      const settingsSnapshot = await transaction.get(settingsReference);
      const roundId = settingsSnapshot.exists() ? settingsSnapshot.data().activeRoundId : null;
      const roundReference = typeof roundId === 'string' && roundId ? doc(db, 'prizeRounds', roundId) : null;
      const roundSnapshot = roundReference ? await transaction.get(roundReference) : null;
      let entryReference = null;
      let participationCode = null;

      if (roundSnapshot?.exists() && roundSnapshot.data().status === 'open') {
        for (let attempt = 0; attempt < 5; attempt += 1) {
          participationCode = createParticipationCode();
          const candidateReference = doc(db, 'prizeEntries', participationCode);
          const candidateSnapshot = await transaction.get(candidateReference);
          if (!candidateSnapshot.exists()) {
            entryReference = candidateReference;
            break;
          }
          participationCode = null;
        }
        if (!entryReference || !participationCode) {
          throw new Error('No fue posible reservar un código único. Inténtelo nuevamente.');
        }
      }

      const opinion = {
        text: result.message,
        optionalName: result.name || null,
        createdAt: serverTimestamp(),
        status: 'new'
      };
      if (participationCode) opinion.participationCode = participationCode;
      transaction.set(opinionReference, opinion);

      if (entryReference && participationCode) {
        transaction.set(entryReference, {
          roundId,
          opinionId: opinionReference.id,
          status: 'pending',
          createdAt: serverTimestamp()
        });
      }
      return participationCode;
    });
    status.textContent = code
      ? `Gracias. Su opinión fue recibida de forma privada. Código de participación: ${code}`
      : 'Gracias. Su opinión fue recibida de forma privada; no hay una actividad de premios abierta, por lo que no se generó un código.';
    status.style.color = '#587250';
    form.reset();
    $('#character-count').textContent = '0 / 500';
  } catch { status.textContent = 'No fue posible enviar la opinión. Inténtelo nuevamente.'; status.style.color = '#b5543e'; }
});

