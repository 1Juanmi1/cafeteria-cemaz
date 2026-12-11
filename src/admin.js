import { auth, addDoc, collection, db, deleteDoc, doc, getDoc, getDocs, onAuthStateChanged, orderBy, query, runTransaction, serverTimestamp, setDoc, signInWithEmailAndPassword, signOut, where } from './firebase.js';
import { escapeHtml, formatFirebaseError, getPrizeEntryAtPosition, getPrizeRoundActions, sortPrizeEntries, validatePrizeName } from './app.js';

const $ = (selector) => document.querySelector(selector);
const ADMIN_UID = 'bIoQmRMp4qUzpc4Apfifq9Zocdt1';
const DEFAULT_PRODUCTS = [
  { name: 'Huevo revuelto', category: 'Desayuno típico' }, { name: 'Huevo estrellado', category: 'Desayuno típico' },
  { name: 'Frijoles', category: 'Desayuno típico' }, { name: 'Plátano', category: 'Desayuno típico' }, { name: 'Chorizo', category: 'Desayuno típico' },
  { name: 'Pan con pasta de pollo', category: 'Panes' }, { name: 'Pan con jamón', category: 'Panes' }, { name: 'Pan con frijol', category: 'Panes' },
  { name: 'Pan con huevo', category: 'Panes' }, { name: 'Pan con chile', category: 'Panes' }, { name: 'Tacos con pollo', category: 'Otras opciones' },
  { name: 'Tamales', category: 'Otras opciones' }, { name: 'Paches', category: 'Otras opciones' }, { name: 'Chuchitos', category: 'Otras opciones' },
  { name: 'Porción de plátano', category: 'Otras opciones' }, { name: 'Atol de haba', category: 'Otras opciones' }, { name: 'Corazón de trigo', category: 'Otras opciones' },
  { name: 'Incaparina', category: 'Otras opciones' }, { name: 'Arroz en leche', category: 'Otras opciones' }, { name: 'Arroz en chocolate', category: 'Otras opciones' }
];
let products = [...DEFAULT_PRODUCTS];
let lunchProducts = [
  { name: 'Pollo al horno', special: false, price: 20, icon: '🍗' },
  { name: 'Carne guisada especial', special: true, price: 25, icon: '🥘' }
];

function firebaseMessage(error, fallback) {
  console.error(fallback, error);
  return `${fallback}. ${formatFirebaseError(error)}`;
}

function showLogin(message = '') {
  $('#admin-login').hidden = false;
  $('#admin-dashboard').hidden = true;
  $('#login-message').textContent = message;
}

function showDashboard() {
  $('#admin-login').hidden = true;
  $('#admin-dashboard').hidden = false;
}

function renderChecklist(selectedNames = []) {
  const options = $('#breakfast-options');
  if (!options) return;
  const groups = products.reduce((result, product) => {
    result[product.category] ??= [];
    result[product.category].push(product);
    return result;
  }, {});
  options.innerHTML = Object.entries(groups).map(([category, items]) => `<fieldset><legend>${category}</legend>${items.map((item) => `<label class="check-row"><input type="checkbox" value="${item.name}" ${selectedNames.includes(item.name) ? 'checked' : ''} /> ${item.name}${item.id ? `<button class="catalog-delete" data-kind="breakfast" data-id="${item.id}" type="button" aria-label="Eliminar ${item.name}">×</button>` : ''}</label>`).join('')}</fieldset>`).join('');
}

function renderLunchCatalog(selectedNames = []) {
  const options = lunchProducts.map((lunch) => `<option value="${lunch.name}">${lunch.icon || '🍽️'} ${lunch.name}${lunch.special ? ' · Especial · Q25' : ' · Q20'}</option>`).join('');
  $('#lunch-one').innerHTML = options;
  $('#lunch-two').innerHTML = options;
  if (selectedNames[0]) $('#lunch-one').value = selectedNames[0];
  if (selectedNames[1]) $('#lunch-two').value = selectedNames[1];
  const list = $('#lunch-products-list');
  queueMicrotask(() => { if (list) list.insertAdjacentHTML('beforeend', lunchProducts.filter((lunch) => lunch.id).map((lunch) => `<button class="catalog-delete" data-kind="lunch" data-id="${lunch.id}" type="button">Eliminar ${lunch.name}</button>`).join('')); });
  if (list) list.innerHTML = lunchProducts.map((lunch) => `<span class="catalog-chip">${lunch.icon || '🍽️'} ${lunch.name}${lunch.special ? ' · Q25' : ' · Q20'}</span>`).join('');
}

async function loadLunchProducts() {
  try {
    const snapshot = await getDocs(query(collection(db, 'lunchProducts'), orderBy('name')));
    if (snapshot.empty) {
      $('#lunch-product-message').textContent = 'No hay almuerzos guardados; se muestran opciones de referencia.';
    } else {
      lunchProducts = snapshot.docs.map((item) => ({ id: item.id, ...item.data() })).filter((item) => item.active !== false);
    }
  } catch (error) {
    $('#lunch-product-message').textContent = firebaseMessage(error, 'No se pudo cargar el catálogo de almuerzos');
  }
  renderLunchCatalog();
}

async function loadProducts() {
  try {
    const snapshot = await getDocs(query(collection(db, 'breakfastProducts'), orderBy('name')));
    if (snapshot.empty) {
      await Promise.all(DEFAULT_PRODUCTS.map((product) => addDoc(collection(db, 'breakfastProducts'), { ...product, active: true, createdAt: serverTimestamp() })));
      products = [...DEFAULT_PRODUCTS];
    } else {
      products = snapshot.docs.map((item) => ({ id: item.id, ...item.data() })).filter((item) => item.active !== false);
    }
  } catch (error) {
    $('#breakfast-product-message').textContent = firebaseMessage(error, 'No se pudo cargar el catálogo de desayunos');
    products = [...DEFAULT_PRODUCTS];
  }
  renderChecklist();
}

async function loadCurrentData() {
  try {
    const lunchSnapshot = await getDocs(query(collection(db, 'dailyLunches'), orderBy('updatedAt', 'desc')));
    const lunches = lunchSnapshot.docs[0]?.data()?.lunches;
    if (lunches) {
      renderLunchCatalog(lunches.map((lunch) => lunch.name));
      $('#lunch-two-special').checked = Boolean(lunches[1]?.special);
    } else {
      $('#lunch-message').textContent = 'Todavía no hay almuerzos publicados.';
    }
  } catch (error) {
    $('#lunch-message').textContent = firebaseMessage(error, 'No se pudieron cargar los almuerzos publicados');
  }

  const publicationStatus = $('#breakfast-published-at');
  try {
    const breakfastSnapshot = await getDoc(doc(db, 'dailyBreakfast', 'current'));
    if (!breakfastSnapshot.exists()) {
      renderChecklist([]);
      if (publicationStatus) publicationStatus.textContent = 'Todavía no se ha publicado una selección.';
      return;
    }

    const publication = breakfastSnapshot.data();
    const selected = Array.isArray(publication.selectedNames) ? publication.selectedNames : [];
    renderChecklist(selected);
    const updatedAt = publication.updatedAt?.toDate?.();
    if (publicationStatus) {
      publicationStatus.textContent = updatedAt
        ? `Última publicación: ${new Intl.DateTimeFormat('es-GT', { dateStyle: 'medium', timeStyle: 'short' }).format(updatedAt)}`
        : 'Hay una selección publicada.';
    }
  } catch (error) {
    console.warn('No se pudo leer la publicación de desayunos', error);
    renderChecklist([]);
    if (publicationStatus) publicationStatus.textContent = firebaseMessage(error, 'No se pudo consultar la publicación de desayunos');
  }
}

async function loadOpinions() {
  const list = $('#opinions-list');
  try {
    const snapshot = await getDocs(query(collection(db, 'opinions'), orderBy('createdAt', 'desc')));
    if (snapshot.empty) {
      list.innerHTML = '<p class="private-empty">Todavía no hay opiniones recibidas.</p>';
      return;
    }
    list.innerHTML = snapshot.docs.map((item) => {
      const opinion = item.data();
      return `<article class="opinion-item"><strong>${escapeHtml(opinion.optionalName || 'Sin nombre')}</strong><p>${escapeHtml(opinion.text)}</p><small>Código: ${escapeHtml(opinion.participationCode || 'No disponible')}</small></article>`;
    }).join('');
  } catch (error) {
    list.innerHTML = `<p class="private-empty">${escapeHtml(firebaseMessage(error, 'No fue posible consultar las opiniones'))}</p>`;
  }
}

async function loadCommunications() {
  const list = $('#communications-list');
  if (!list) return;
  try {
    const snapshot = await getDocs(query(collection(db, 'communications'), orderBy('createdAt', 'desc')));
    list.innerHTML = snapshot.empty ? '<p class="private-empty">No hay comunicados publicados.</p>' : snapshot.docs.map((item) => `<article class="communication-item"><strong>${item.data().title}</strong><p>${item.data().content}</p><button class="button button-light delete-communication" data-id="${item.id}" type="button">Eliminar</button></article>`).join('');
  } catch (error) {
    list.innerHTML = `<p class="private-empty">${escapeHtml(firebaseMessage(error, 'No fue posible consultar los comunicados'))}</p>`;
  }
}

async function loadSurvey() {
  try {
    const snapshot = await getDocs(query(collection(db, 'surveys'), orderBy('updatedAt', 'desc')));
    const survey = snapshot.docs[0]?.data();
    if (!survey) {
      $('#survey-admin-message').textContent = 'Todavía no hay una encuesta publicada.';
      return;
    }
    $('#survey-question').value = survey.question || '';
    ['one', 'two', 'three'].forEach((key, index) => { $(`#survey-option-${key}`).value = survey.options?.[index] || ''; });
  } catch (error) { $('#survey-admin-message').textContent = firebaseMessage(error, 'No se pudo cargar la encuesta'); }
}

function prizeRoundLabel(round) {
  if (round.status === 'open') return 'Actividad abierta';
  if (round.status === 'closed') return 'Cerrada · selección pendiente';
  if (round.status === 'drawn' && round.winnerClaimed) return 'Premio entregado';
  if (round.status === 'drawn') return 'Ganador elegido · pendiente de entrega';
  return 'Estado desconocido';
}

function renderPrizeAdmin(rounds, activeRoundId, entriesByRound) {
  const activeRound = rounds.find((round) => round.id === activeRoundId);
  const displayedRound = activeRound || rounds[0];
  const displayedEntries = displayedRound ? entriesByRound.get(displayedRound.id) || [] : [];
  const summary = $('#prize-round-status');
  const entryCount = $('#prize-entry-count');
  const entryList = $('#prize-entry-list');
  const history = $('#prize-round-history');

  if (!displayedRound) {
    if (summary) summary.textContent = 'Todavía no hay actividades de premios.';
    if (entryCount) entryCount.textContent = '';
    if (entryList) entryList.innerHTML = '';
  } else {
    if (summary) summary.textContent = `${displayedRound.prizeName} · ${prizeRoundLabel(displayedRound)}`;
    if (entryCount) entryCount.textContent = `${displayedEntries.length} participaciones, numeradas por hora de registro.`;
    if (entryList) {
      entryList.innerHTML = displayedEntries.length
        ? displayedEntries.map((entry, index) => `<span class="catalog-chip"><strong>${index + 1}.</strong> <code>${escapeHtml(entry.code)}</code></span>`).join('')
        : '<p class="private-empty">Todavía no hay códigos para esta actividad.</p>';
    }
  }

  if (history) {
    history.innerHTML = rounds.length ? rounds.map((round) => {
      const actions = getPrizeRoundActions({ round, activeRoundId });
      const buttons = actions.filter((action) => action !== 'select-winner').map((action) => {
        const label = { close: 'Cerrar actividad', claim: 'Marcar como entregado' }[action];
        return `<button class="button button-light" data-prize-action="${action}" data-round-id="${escapeHtml(round.id)}" type="button">${label}</button>`;
      }).join('');
      const winner = round.winnerCode
        ? `<p><small>Participación ganadora: ${escapeHtml(String(round.winnerPosition ?? 'No registrada'))}. Código: <code>${escapeHtml(round.winnerCode)}</code></small></p>`
        : '';
      const roundEntries = entriesByRound.get(round.id) || [];
      const winnerPicker = actions.includes('select-winner')
        ? roundEntries.length
          ? `<p>Participantes en orden de registro:</p><div class="catalog-list prize-round-entry-list">${roundEntries.map((entry, index) => `<span class="catalog-chip"><strong>${index + 1}.</strong> <code>${escapeHtml(entry.code)}</code></span>`).join('')}</div><form class="admin-form prize-winner-form" data-round-id="${escapeHtml(round.id)}"><label>Posición ganadora (1–${roundEntries.length})<input name="winner-position" type="number" min="1" max="${roundEntries.length}" step="1" required /></label><button class="button button-primary" type="submit">Elegir número ganador</button></form>`
          : '<p class="private-empty">No hay participaciones; no se puede elegir un ganador.</p>'
        : '';
      return `<article class="communication-item"><strong>${escapeHtml(round.prizeName)}</strong><p>${prizeRoundLabel(round)}</p>${winner}${winnerPicker}${buttons}</article>`;
    }).join('') : '<p class="private-empty">Aún no hay sorteos anteriores.</p>';
  }
}

async function loadPrizeAdmin() {
  const message = $('#prize-admin-message');
  try {
    const [settingsSnapshot, roundsSnapshot] = await Promise.all([
      getDoc(doc(db, 'prizeSettings', 'current')),
      getDocs(collection(db, 'prizeRounds'))
    ]);
    const settings = settingsSnapshot.exists() ? settingsSnapshot.data() : {};
    const rounds = roundsSnapshot.docs.map((item) => ({ id: item.id, ...item.data() }))
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    const activeRoundId = settings.activeRoundId || null;
    if (activeRoundId && !rounds.some((round) => round.id === activeRoundId)) {
      throw new Error('La actividad activa no aparece en el historial de sorteos.');
    }

    const roundEntries = await Promise.all(rounds.map(async (round) => {
      const entriesSnapshot = await getDocs(query(collection(db, 'prizeEntries'), where('roundId', '==', round.id)));
      const entries = sortPrizeEntries(entriesSnapshot.docs.map((item) => ({ ...item.data(), code: item.id })));
      return [round.id, entries];
    }));
    renderPrizeAdmin(rounds, activeRoundId, new Map(roundEntries));
    if (message) message.textContent = '';
    return true;
  } catch (error) {
    console.error('No se pudo cargar la administración de premios', error);
    if (message) message.textContent = firebaseMessage(error, 'No se pudo consultar la actividad de premios');
    return false;
  }
}

async function loadVisibility() {
  try {
    const snapshot = await getDocs(query(collection(db, 'siteSettings'), orderBy('updatedAt', 'desc')));
    const settings = snapshot.docs[0]?.data();
    if (!settings) {
      $('#visibility-message').textContent = 'No hay configuración guardada; se usará la visibilidad predeterminada.';
      return;
    }
    $('#survey-visibility').value = settings.surveyActive === false ? 'soon' : 'active';
  } catch (error) { $('#visibility-message').textContent = firebaseMessage(error, 'No se pudo cargar la visibilidad'); }
}

onAuthStateChanged(auth, async (user) => {
  if (!user) { showLogin(); return; }
  if (user.uid !== ADMIN_UID) {
    try {
      await signOut(auth);
      showLogin('Esta cuenta no tiene autorización administrativa.');
    } catch (error) {
      showLogin(firebaseMessage(error, 'No fue posible cerrar la sesión no autorizada'));
    }
    return;
  }
  showDashboard();
  await loadProducts();
  await loadLunchProducts();
  await loadCurrentData();
  await loadOpinions();
  await loadCommunications();
  await loadSurvey();
  await loadVisibility();
  await loadPrizeAdmin();
});

async function openPrizeRound(prizeName) {
  const settingsReference = doc(db, 'prizeSettings', 'current');
  const roundReference = doc(collection(db, 'prizeRounds'));
  await runTransaction(db, async (transaction) => {
    const settingsSnapshot = await transaction.get(settingsReference);
    if (settingsSnapshot.exists() && settingsSnapshot.data().activeRoundId) {
      throw new Error('Cierre la actividad actual antes de iniciar otra.');
    }

    transaction.set(roundReference, {
      prizeName,
      status: 'open',
      winnerCode: null,
      winnerClaimed: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    transaction.set(settingsReference, {
      activeRoundId: roundReference.id,
      latestRoundId: roundReference.id,
      updatedAt: serverTimestamp(),
      updatedBy: auth.currentUser.uid
    });
  });
}

async function closePrizeRound(roundId) {
  const settingsReference = doc(db, 'prizeSettings', 'current');
  const roundReference = doc(db, 'prizeRounds', roundId);
  await runTransaction(db, async (transaction) => {
    const settingsSnapshot = await transaction.get(settingsReference);
    const roundSnapshot = await transaction.get(roundReference);
    if (!settingsSnapshot.exists() || settingsSnapshot.data().activeRoundId !== roundId
      || !roundSnapshot.exists() || roundSnapshot.data().status !== 'open') {
      throw new Error('La actividad ya no está abierta.');
    }

    transaction.set(roundReference, { status: 'closed', updatedAt: serverTimestamp() }, { merge: true });
    transaction.set(settingsReference, {
      activeRoundId: null,
      latestRoundId: roundId,
      updatedAt: serverTimestamp(),
      updatedBy: auth.currentUser.uid
    }, { merge: true });
  });
}

async function selectPrizeWinner(roundId, position) {
  const entriesSnapshot = await getDocs(query(collection(db, 'prizeEntries'), where('roundId', '==', roundId)));
  const entries = sortPrizeEntries(entriesSnapshot.docs.map((item) => ({ ...item.data(), code: item.id })));
  const winner = getPrizeEntryAtPosition(entries, position);

  const roundReference = doc(db, 'prizeRounds', roundId);
  const entryReference = doc(db, 'prizeEntries', winner.code);
  await runTransaction(db, async (transaction) => {
    const roundSnapshot = await transaction.get(roundReference);
    const entrySnapshot = await transaction.get(entryReference);
    if (!roundSnapshot.exists() || roundSnapshot.data().status !== 'closed' || roundSnapshot.data().winnerCode) {
      throw new Error('Esta actividad ya fue sorteada o no está cerrada.');
    }
    if (!entrySnapshot.exists() || entrySnapshot.data().roundId !== roundId) {
      throw new Error('La participación seleccionada ya no pertenece a esta actividad.');
    }
    transaction.set(roundReference, {
      status: 'drawn',
      winnerCode: winner.code,
      winnerPosition: position,
      participantCount: entries.length,
      winnerClaimed: false,
      winnerDrawnAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    }, { merge: true });
  });
  return `Ganó la participación número ${position} de ${entries.length}. Código: ${winner.code}.`;
}

async function claimPrize(roundId) {
  const roundReference = doc(db, 'prizeRounds', roundId);
  await runTransaction(db, async (transaction) => {
    const roundSnapshot = await transaction.get(roundReference);
    const round = roundSnapshot.exists() ? roundSnapshot.data() : null;
    if (!round || round.status !== 'drawn' || !round.winnerCode || round.winnerClaimed) {
      throw new Error('Este premio ya fue entregado o aún no tiene ganador.');
    }
    transaction.set(roundReference, {
      winnerClaimed: true,
      winnerClaimedAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    }, { merge: true });
  });
}

$('#login-form')?.addEventListener('submit', async (event) => {
  event.preventDefault();
  $('#login-message').textContent = 'Verificando acceso...';
  try {
    await signInWithEmailAndPassword(auth, $('#admin-user').value.trim(), $('#admin-password').value);
  } catch (error) {
    $('#login-message').textContent = firebaseMessage(error, 'No fue posible iniciar sesión');
  }
});

$('#logout-button')?.addEventListener('click', async () => {
  try {
    await signOut(auth);
  } catch (error) {
    $('#logout-message').textContent = firebaseMessage(error, 'No fue posible cerrar la sesión');
  }
});

$('#prize-form')?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const validation = validatePrizeName($('#prize-name').value);
  const message = $('#prize-admin-message');
  if (!validation.valid) {
    message.textContent = validation.error;
    return;
  }
  try {
    await openPrizeRound(validation.name);
    form.reset();
    if (await loadPrizeAdmin()) message.textContent = 'La actividad de premios quedó abierta.';
  } catch (error) {
    message.textContent = firebaseMessage(error, 'No fue posible abrir la actividad');
  }
});

$('#prize-round-history')?.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-prize-action]');
  if (!button) return;
  button.disabled = true;
  const message = $('#prize-admin-message');
  const { prizeAction: action, roundId } = button.dataset;
  try {
    let resultMessage = '';
    if (action === 'close') {
      await closePrizeRound(roundId);
      resultMessage = 'La actividad quedó cerrada.';
    } else if (action === 'claim') {
      await claimPrize(roundId);
      resultMessage = 'El premio quedó marcado como entregado.';
    } else {
      return;
    }
    if (await loadPrizeAdmin()) message.textContent = resultMessage;
  } catch (error) {
    const errorMessage = firebaseMessage(error, 'No fue posible actualizar la actividad');
    await loadPrizeAdmin();
    message.textContent = errorMessage;
  }
});

$('#prize-round-history')?.addEventListener('submit', async (event) => {
  const form = event.target.closest('.prize-winner-form');
  if (!form) return;
  event.preventDefault();
  const controls = [...form.querySelectorAll('input, button')];
  const button = form.querySelector('button[type="submit"]');
  const originalButtonText = button.textContent;
  const message = $('#prize-admin-message');
  const roundId = form.dataset.roundId;
  const position = Number(form.querySelector('[name="winner-position"]').value);
  controls.forEach((control) => { control.disabled = true; });
  button.textContent = 'Guardando ganador...';
  message.textContent = 'Guardando la selección del ganador...';
  try {
    const resultMessage = await selectPrizeWinner(roundId, position);
    if (await loadPrizeAdmin()) {
      message.textContent = resultMessage;
    } else {
      message.textContent = `${resultMessage} No se pudo actualizar el panel: ${message.textContent}`;
    }
  } catch (error) {
    const errorMessage = firebaseMessage(error, 'No fue posible seleccionar el ganador');
    await loadPrizeAdmin();
    message.textContent = errorMessage;
  } finally {
    controls.forEach((control) => { control.disabled = false; });
    button.textContent = originalButtonText;
  }
});

$('#lunch-product-form')?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const special = $('#lunch-product-special').checked;
  if (lunchProducts.some((lunch) => lunch.name.toLowerCase() === $('#lunch-product-name').value.trim().toLowerCase())) {
    $('#lunch-product-message').textContent = 'Ese almuerzo ya existe en el catálogo.';
    return;
  }
  const product = { name: $('#lunch-product-name').value.trim(), special, price: special ? 25 : 20, icon: $('#lunch-product-emoji').value, active: true, createdAt: serverTimestamp() };
  try {
    const reference = await addDoc(collection(db, 'lunchProducts'), product);
    lunchProducts.push({ ...product, id: reference.id });
    renderLunchCatalog();
    form.reset();
    $('#lunch-product-message').textContent = 'El almuerzo fue agregado al catálogo.';
  } catch (error) { $('#lunch-product-message').textContent = firebaseMessage(error, 'No fue posible agregar el almuerzo'); }
});

$('#lunch-form')?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const firstCatalogLunch = lunchProducts.find((lunch) => lunch.name === $('#lunch-one').value);
  const secondCatalogLunch = lunchProducts.find((lunch) => lunch.name === $('#lunch-two').value);
  const lunches = [
    { name: firstCatalogLunch?.name || $('#lunch-one').value, special: Boolean(firstCatalogLunch?.special), price: firstCatalogLunch?.special ? 25 : 20 },
    { name: secondCatalogLunch?.name || $('#lunch-two').value, special: $('#lunch-two-special').checked, price: $('#lunch-two-special').checked ? 25 : 20 }
  ];
  try {
    await setDoc(doc(db, 'dailyLunches', 'current'), { lunches, updatedAt: serverTimestamp(), updatedBy: auth.currentUser.uid });
    await Promise.all(lunches.map((lunch) => addDoc(collection(db, 'lunchProducts'), { ...lunch, active: true, createdAt: serverTimestamp() })));
    $('#lunch-message').textContent = 'Los almuerzos fueron publicados y guardados.';
  } catch (error) { $('#lunch-message').textContent = firebaseMessage(error, 'No fue posible publicar los almuerzos'); }
});

$('#breakfast-product-form')?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const selectedNames = [...$('#breakfast-form input:checked')].map((input) => input.value);
  if (products.some((item) => item.name.toLowerCase() === $('#breakfast-product-name').value.trim().toLowerCase())) {
    $('#breakfast-product-message').textContent = 'Ese producto ya existe en el catálogo.';
    return;
  }
  const product = { name: $('#breakfast-product-name').value.trim(), category: $('#breakfast-product-category').value, active: true, createdAt: serverTimestamp() };
  try {
    const reference = await addDoc(collection(db, 'breakfastProducts'), product);
    products.push({ ...product, id: reference.id });
    renderChecklist(selectedNames);
    form.reset();
    $('#breakfast-product-message').textContent = 'El producto fue agregado al catálogo.';
  } catch (error) { $('#breakfast-product-message').textContent = firebaseMessage(error, 'No fue posible agregar el producto'); }
});

$('#breakfast-form')?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = $('#publish-breakfast');
  const controls = [...form.querySelectorAll('input, button')];
  const message = $('#breakfast-message');
  const selectedNames = [...form.querySelectorAll('input:checked')].map((input) => input.value);
  const publishedAt = new Intl.DateTimeFormat('es-GT', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date());
  controls.forEach((control) => { control.disabled = true; });
  button.textContent = 'Publicando...';
  message.textContent = 'Publicando la selección de desayunos...';
  try {
    await setDoc(doc(db, 'dailyBreakfast', 'current'), { selectedNames, updatedAt: serverTimestamp(), updatedBy: auth.currentUser.uid });
    message.textContent = 'La selección de desayunos fue publicada.';
    message.style.color = '#587250';
    const publicationStatus = $('#breakfast-published-at');
    if (publicationStatus) publicationStatus.textContent = `Última publicación: ${publishedAt}`;
  } catch (error) {
    message.textContent = firebaseMessage(error, 'No fue posible publicar los desayunos');
    message.style.color = '#b5543e';
  } finally {
    controls.forEach((control) => { control.disabled = false; });
    button.textContent = 'Publicar desayunos seleccionados';
  }
});

$('#notice-form')?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  try {
    await addDoc(collection(db, 'communications'), { title: $('#notice-title').value.trim(), content: $('#notice-body').value.trim(), active: true, createdAt: serverTimestamp(), createdBy: auth.currentUser.uid });
    $('#notice-message').textContent = 'El comunicado fue publicado.';
    form.reset();
    await loadCommunications();
  } catch (error) { $('#notice-message').textContent = firebaseMessage(error, 'No fue posible publicar el comunicado'); }
});

$('#communications-list')?.addEventListener('click', async (event) => {
  const button = event.target.closest('.delete-communication');
  if (!button) return;
  if (!confirm('¿Desea eliminar este comunicado?')) return;
  try {
    await deleteDoc(doc(db, 'communications', button.dataset.id));
    await loadCommunications();
    $('#notice-message').textContent = 'El comunicado fue eliminado.';
  } catch (error) {
    $('#notice-message').textContent = firebaseMessage(error, 'No fue posible eliminar el comunicado');
  }
});

$('#survey-admin-form')?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const options = [$('#survey-option-one').value.trim(), $('#survey-option-two').value.trim(), $('#survey-option-three').value.trim()];
  try {
    await setDoc(doc(db, 'surveys', 'current'), { question: $('#survey-question').value.trim(), options, active: true, updatedAt: serverTimestamp(), updatedBy: auth.currentUser.uid });
    $('#survey-admin-message').textContent = 'La encuesta fue publicada.';
  } catch (error) { $('#survey-admin-message').textContent = firebaseMessage(error, 'No fue posible publicar la encuesta'); }
});

$('#visibility-form')?.addEventListener('submit', async (event) => {
  event.preventDefault();
  try {
    await setDoc(doc(db, 'siteSettings', 'current'), {
      surveyActive: $('#survey-visibility').value === 'active',
      updatedAt: serverTimestamp(),
      updatedBy: auth.currentUser.uid
    });
    $('#visibility-message').textContent = 'La visibilidad pública fue actualizada.';
  } catch (error) { $('#visibility-message').textContent = firebaseMessage(error, 'No fue posible actualizar la visibilidad'); }
});

$('#breakfast-form')?.addEventListener('click', async (event) => {
  const button = event.target.closest('.catalog-delete');
  if (!button) return;
  if (!confirm('¿Desea eliminar este producto del catálogo?')) return;
  try {
    await deleteDoc(doc(db, 'breakfastProducts', button.dataset.id));
    products = products.filter((item) => item.id !== button.dataset.id);
    renderChecklist([...$('#breakfast-form input:checked')].map((input) => input.value));
    $('#breakfast-product-message').textContent = 'El producto fue eliminado del catálogo.';
  } catch (error) { $('#breakfast-product-message').textContent = firebaseMessage(error, 'No fue posible eliminar el producto'); }
});

$('#lunch-products-list')?.addEventListener('click', async (event) => {
  const button = event.target.closest('.catalog-delete');
  if (!button) return;
  if (!confirm('¿Desea eliminar este almuerzo del catálogo?')) return;
  try {
    await deleteDoc(doc(db, 'lunchProducts', button.dataset.id));
    lunchProducts = lunchProducts.filter((item) => item.id !== button.dataset.id);
    renderLunchCatalog();
    $('#lunch-product-message').textContent = 'El almuerzo fue eliminado del catálogo.';
  } catch (error) { $('#lunch-product-message').textContent = firebaseMessage(error, 'No fue posible eliminar el almuerzo'); }
});
