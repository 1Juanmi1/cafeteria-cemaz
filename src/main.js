import { createParticipationCode, getCodeStatus, statusMessage, validateOpinion } from './app.js';

const $ = (selector) => document.querySelector(selector);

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
