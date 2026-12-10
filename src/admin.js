import { auth, addDoc, collection, db, deleteDoc, doc, getDocs, onAuthStateChanged, orderBy, query, serverTimestamp, setDoc, signInWithEmailAndPassword, signOut } from './firebase.js';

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
const DEFAULT_SELECTED = ['Huevo revuelto', 'Frijoles', 'Plátano', 'Pan con pasta de pollo', 'Tacos con pollo', 'Atol de haba'];
let products = [...DEFAULT_PRODUCTS];
let lunchProducts = [
  { name: 'Pollo al horno', special: false, price: 20, icon: '🍗' },
  { name: 'Carne guisada especial', special: true, price: 25, icon: '🥘' }
];

function firebaseMessage(error, fallback) {
  console.error(fallback, error);
  if (error?.code === 'permission-denied') {
    return 'Firebase rechazó la operación. Verifique que las reglas estén publicadas y que el documento admins use el UID correcto.';
  }
  if (error?.code === 'failed-precondition') {
    return 'Firebase requiere una configuración adicional. Revise la consola de Firestore.';
  }
  const detail = error?.message || String(error || 'error desconocido');
  return `${fallback}: ${detail}`;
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

function renderChecklist(selectedNames = DEFAULT_SELECTED) {
  const form = $('#breakfast-form');
  const groups = products.reduce((result, product) => {
    result[product.category] ??= [];
    result[product.category].push(product);
    return result;
  }, {});
  form.innerHTML = Object.entries(groups).map(([category, items]) => `<fieldset><legend>${category}</legend>${items.map((item) => `<label class="check-row"><input type="checkbox" value="${item.name}" ${selectedNames.includes(item.name) ? 'checked' : ''} /> ${item.name}${item.id ? `<button class="catalog-delete" data-kind="breakfast" data-id="${item.id}" type="button" aria-label="Eliminar ${item.name}">×</button>` : ''}</label>`).join('')}</fieldset>`).join('');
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
    if (!snapshot.empty) lunchProducts = snapshot.docs.map((item) => ({ id: item.id, ...item.data() })).filter((item) => item.active !== false);
  } catch (error) {
    console.warn('No se pudo cargar el catálogo de almuerzos', error);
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
    console.warn('No se pudo cargar el catálogo de desayunos', error);
    products = [...DEFAULT_PRODUCTS];
  }
  renderChecklist();
}

async function loadCurrentData() {
  try {
    const [lunchSnapshot, breakfastSnapshot] = await Promise.all([
      getDocs(query(collection(db, 'dailyLunches'), orderBy('updatedAt', 'desc'))),
      getDocs(query(collection(db, 'dailyBreakfast'), orderBy('updatedAt', 'desc')))
    ]);
    const lunches = lunchSnapshot.docs[0]?.data()?.lunches;
    const selected = breakfastSnapshot.docs[0]?.data()?.selectedNames;
    if (lunches) {
      renderLunchCatalog(lunches.map((lunch) => lunch.name));
      $('#lunch-two-special').checked = Boolean(lunches[1]?.special);
    }
    renderChecklist(selected?.length ? selected : DEFAULT_SELECTED);
  } catch (error) {
    console.warn('No se pudieron cargar los datos publicados', error);
    renderChecklist();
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
      return `<article class="opinion-item"><strong>${opinion.optionalName || 'Sin nombre'}</strong><p>${opinion.text}</p><small>Código: ${opinion.participationCode || 'No disponible'}</small></article>`;
    }).join('');
  } catch {
    list.innerHTML = '<p class="private-empty">No fue posible consultar las opiniones.</p>';
  }
}

async function loadCommunications() {
  const list = $('#communications-list');
  if (!list) return;
  try {
    const snapshot = await getDocs(query(collection(db, 'communications'), orderBy('createdAt', 'desc')));
    list.innerHTML = snapshot.empty ? '<p class="private-empty">No hay comunicados publicados.</p>' : snapshot.docs.map((item) => `<article class="communication-item"><strong>${item.data().title}</strong><p>${item.data().content}</p><button class="button button-light delete-communication" data-id="${item.id}" type="button">Eliminar</button></article>`).join('');
  } catch (error) {
    list.innerHTML = `<p class="private-empty">${firebaseMessage(error, 'No fue posible consultar los comunicados')}</p>`;
  }
}

async function loadSurvey() {
  try {
    const snapshot = await getDocs(query(collection(db, 'surveys'), orderBy('updatedAt', 'desc')));
    const survey = snapshot.docs[0]?.data();
    if (!survey) return;
    $('#survey-question').value = survey.question || '';
    ['one', 'two', 'three'].forEach((key, index) => { $(`#survey-option-${key}`).value = survey.options?.[index] || ''; });
  } catch (error) { console.warn('No se pudo cargar la encuesta', error); }
}

async function loadVisibility() {
  try {
    const snapshot = await getDocs(query(collection(db, 'siteSettings'), orderBy('updatedAt', 'desc')));
    const settings = snapshot.docs[0]?.data();
    if (!settings) return;
    $('#survey-visibility').value = settings.surveyActive === false ? 'soon' : 'active';
    $('#prize-visibility').value = settings.prizeActive === false ? 'soon' : 'active';
  } catch (error) { console.warn('No se pudo cargar la visibilidad', error); }
}

onAuthStateChanged(auth, async (user) => {
  if (!user) { showLogin(); return; }
  if (user.uid !== ADMIN_UID) {
    await signOut(auth);
    showLogin('Esta cuenta no tiene autorización administrativa.');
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
});

$('#login-form')?.addEventListener('submit', async (event) => {
  event.preventDefault();
  $('#login-message').textContent = 'Verificando acceso...';
  try {
    await signInWithEmailAndPassword(auth, $('#admin-user').value.trim(), $('#admin-password').value);
  } catch {
    $('#login-message').textContent = 'El correo o la contraseña no son válidos.';
  }
});

$('#logout-button')?.addEventListener('click', () => signOut(auth));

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
  if (products.some((item) => item.name.toLowerCase() === $('#breakfast-product-name').value.trim().toLowerCase())) {
    $('#breakfast-product-message').textContent = 'Ese producto ya existe en el catálogo.';
    return;
  }
  const product = { name: $('#breakfast-product-name').value.trim(), category: $('#breakfast-product-category').value, active: true, createdAt: serverTimestamp() };
  try {
    const reference = await addDoc(collection(db, 'breakfastProducts'), product);
    products.push({ ...product, id: reference.id });
    renderChecklist();
    form.reset();
    $('#breakfast-product-message').textContent = 'El producto fue agregado al catálogo.';
  } catch (error) { $('#breakfast-product-message').textContent = firebaseMessage(error, 'No fue posible agregar el producto'); }
});

$('#publish-breakfast')?.addEventListener('click', async () => {
  const selectedNames = [...$('#breakfast-form input:checked')].map((input) => input.value);
  try {
    await setDoc(doc(db, 'dailyBreakfast', 'current'), { selectedNames, updatedAt: serverTimestamp(), updatedBy: auth.currentUser.uid });
    $('#breakfast-message').textContent = 'La selección de desayunos fue publicada.';
  } catch (error) { $('#breakfast-message').textContent = firebaseMessage(error, 'No fue posible publicar los desayunos'); }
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
      prizeActive: $('#prize-visibility').value === 'active',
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
  } catch (error) { $('#lunch-product-message').textContent = firebaseMessage(error, 'No fue posible eliminar el almuerzo'); }
});
