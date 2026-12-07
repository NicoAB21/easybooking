// EasyBooking : front sans framework. Tout texte venant du serveur passe par textContent, jamais interprété comme du HTML.
'use strict';

const $ = (sel) => document.querySelector(sel);

/** Crée un élément : el('p', { class: 'x' }, 'texte', autreElement). */
function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v == null) continue;
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children) node.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return node;
}

async function api(method, url, body) {
  const res = await fetch(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'same-origin',
  });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (res.status === 401 && !['/api/login', '/api/register'].includes(url)) {
    location.href = '/';
    throw new Error('Session expirée');
  }
  if (!res.ok) throw new Error(data?.error ?? `Erreur ${res.status}`);
  return data;
}

function showAlert(target, message, type = 'error') {
  target.className = `alert alert-${type}`;
  target.textContent = message;
}

const pad = (n) => String(n).padStart(2, '0');
const hourLabel = (h) => `${pad(h)}:00`;
const localISODate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const tomorrow = () => localISODate(new Date(Date.now() + 86400000));
const formatDate = (iso) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const EQUIPMENT = { wifi: 'Wi-Fi', tv: 'Télévision', clim: 'Climatisation', bureau: 'Bureau', baignoire: 'Baignoire', vue: 'Vue' };

function fillHours(select, from, to, selected) {
  select.replaceChildren(...Array.from({ length: to - from + 1 }, (_, i) => {
    const h = from + i;
    return el('option', { value: h, selected: h === selected }, hourLabel(h));
  }));
}

function renderNav(user) {
  const nav = $('#nav');
  const page = document.body.dataset.page;
  if (!user) {
    nav.replaceChildren(
      el('a', { href: '/register.html', 'aria-current': page === 'register' ? 'page' : false }, 'Créer un compte'),
      el('a', { href: '/', 'aria-current': page === 'login' ? 'page' : false }, 'Se connecter'),
    );
    return;
  }
  nav.replaceChildren(
    el('a', { href: '/rooms.html', 'aria-current': page === 'rooms' ? 'page' : false }, 'Chambres'),
    el('a', { href: '/reservations.html', 'aria-current': page === 'reservations' ? 'page' : false }, 'Mes réservations'),
    el('span', { class: 'user', 'data-testid': 'current-user' }, user.username),
    el('button', {
      type: 'button',
      id: 'logout',
      onclick: async () => {
        await api('POST', '/api/logout');
        location.href = '/';
      },
    }, 'Se déconnecter'),
  );
}

async function currentUser() {
  const res = await fetch('/api/me', { credentials: 'same-origin' });
  return res.ok ? res.json() : null;
}

// --- Pages publiques ---

async function loginPage() {
  const user = await currentUser();
  if (user) return (location.href = '/rooms.html');
  renderNav(null);
  if (new URLSearchParams(location.search).has('registered')) {
    showAlert($('#alert'), 'Compte créé avec succès. Vous pouvez vous connecter.', 'success');
  }
  $('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('POST', '/api/login', { email: $('#email').value, password: $('#password').value });
      location.href = '/rooms.html';
    } catch (err) {
      showAlert($('#alert'), err.message);
    }
  });
}

async function registerPage() {
  renderNav(null);
  $('#register-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('POST', '/api/register', {
        username: $('#username').value,
        email: $('#email').value,
        password: $('#password').value,
      });
      showAlert($('#alert'), 'Compte créé avec succès ! Redirection vers la connexion…', 'success');
      e.target.reset();
      setTimeout(() => (location.href = '/?registered=1'), 1200);
    } catch (err) {
      showAlert($('#alert'), err.message);
    }
  });
}

// --- Chambres + réservation ---

async function roomsPage(user) {
  const form = $('#filters');
  $('#f-date').value = '';
  $('#f-date').min = localISODate(new Date());
  fillHours($('#f-start'), 8, 19, 10);
  fillHours($('#f-end'), 9, 20, 12);

  async function load() {
    const params = new URLSearchParams();
    if ($('#f-capacity').value) params.set('minCapacity', $('#f-capacity').value);
    if ($('#f-equipment').value) params.set('equipment', $('#f-equipment').value);
    const date = $('#f-date').value;
    if (date) {
      params.set('date', date);
      params.set('start', $('#f-start').value);
      params.set('end', $('#f-end').value);
    }
    $('#alert').className = 'alert';
    $('#alert').textContent = '';
    try {
      const rooms = await api('GET', `/api/rooms?${params}`);
      $('#results-title').textContent = date
        ? `${rooms.length} chambre(s) disponible(s) le ${formatDate(date)}, ${hourLabel(+$('#f-start').value)}–${hourLabel(+$('#f-end').value)}`
        : `${rooms.length} chambre(s)`;
      renderRooms(rooms);
    } catch (err) {
      showAlert($('#alert'), err.message);
      renderRooms([]);
    }
  }

  function renderRooms(rooms) {
    if (!rooms.length) {
      $('#rooms').replaceChildren(el('p', { class: 'empty' }, 'Aucune chambre ne correspond à votre recherche.'));
      return;
    }
    $('#rooms').replaceChildren(...rooms.map((room) => el('article', { class: `room-card${room.available ? '' : ' off'}`, 'data-testid': 'room-card' },
      el('img', { src: room.image, alt: `Photo de ${room.name}` }),
      el('div', {},
        el('h3', {}, room.name),
        el('div', { class: 'room-meta' }, `Jusqu'à ${room.capacity} personne(s)`),
        el('ul', { class: 'chips', 'aria-label': 'Équipements' }, ...room.equipment.map((e) => el('li', {}, EQUIPMENT[e] ?? e))),
      ),
      el('div', { class: 'room-side' },
        el('span', { class: 'badge', title: 'Capacité' }, `${room.capacity} pers.`),
        room.available
          ? el('span', { class: 'status-ok' }, room.inService ? 'Disponible' : '')
          : el('span', { class: 'status-off' }, 'Hors service'),
        el('button', { class: 'btn', type: 'button', disabled: !room.available, onclick: () => openBooking(room) }, 'Réserver'),
      ),
    )));
  }

  // Modale : étape 1 choix du créneau, étape 2 récapitulatif + confirmation (FR-017).
  const dialog = $('#booking');
  let room = null;

  function setStep(confirm) {
    $('#step-choose').hidden = confirm;
    $('#step-confirm').hidden = !confirm;
    $('#b-next').hidden = confirm;
    $('#b-confirm').hidden = !confirm;
    $('#b-back').hidden = !confirm;
  }

  async function showBooked() {
    const date = $('#b-date').value;
    if (!date) return ($('#b-booked').textContent = '');
    const { bookedSlots } = await api('GET', `/api/rooms/${room.id}?date=${encodeURIComponent(date)}`);
    $('#b-booked').textContent = bookedSlots.length
      ? `Déjà réservé ce jour : ${bookedSlots.map((s) => `${hourLabel(s.start)}–${hourLabel(s.end)}`).join(', ')}`
      : 'Aucune réservation ce jour, tous les créneaux sont libres.';
  }

  function openBooking(r) {
    room = r;
    $('#booking-title').textContent = `Réserver : ${r.name}`;
    $('#booking-alert').className = 'alert';
    $('#booking-alert').textContent = '';
    $('#b-date').min = localISODate(new Date());
    $('#b-date').value = $('#f-date').value || tomorrow();
    fillHours($('#b-start'), 8, 19, +$('#f-start').value || 10);
    fillHours($('#b-end'), 9, 20, +$('#f-end').value || 12);
    setStep(false);
    showBooked();
    dialog.showModal();
  }

  $('#b-date').addEventListener('change', showBooked);
  $('#b-cancel').addEventListener('click', () => dialog.close());
  $('#b-back').addEventListener('click', () => setStep(false));
  $('#b-next').addEventListener('click', () => {
    const start = +$('#b-start').value, end = +$('#b-end').value;
    if (!$('#b-date').value) return showAlert($('#booking-alert'), 'Choisissez une date');
    if (end <= start) return showAlert($('#booking-alert'), "L'heure de fin doit être après l'heure de début");
    $('#recap').replaceChildren(
      el('dt', {}, 'Chambre'), el('dd', {}, room.name),
      el('dt', {}, 'Date'), el('dd', {}, formatDate($('#b-date').value)),
      el('dt', {}, 'Créneau'), el('dd', {}, `${hourLabel(start)} – ${hourLabel(end)} (${end - start} h)`),
      el('dt', {}, 'Au nom de'), el('dd', {}, user.username),
    );
    setStep(true);
  });
  $('#b-confirm').addEventListener('click', async () => {
    try {
      await api('POST', '/api/reservations', {
        roomId: room.id,
        date: $('#b-date').value,
        start: +$('#b-start').value,
        end: +$('#b-end').value,
      });
      dialog.close();
      showAlert($('#alert'), `Réservation confirmée : ${room.name}, ${formatDate($('#b-date').value)}. Retrouvez-la dans « Mes réservations ».`, 'success');
      $('#alert').scrollIntoView({ block: 'center' });
    } catch (err) {
      setStep(false);
      showAlert($('#booking-alert'), err.message);
    }
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    load();
  });
  $('#reset').addEventListener('click', () => {
    form.reset();
    $('#f-date').value = '';
    load();
  });
  await load();
}

// --- Mes réservations ---

async function reservationsPage() {
  async function load() {
    const { upcoming, past } = await api('GET', '/api/reservations');
    const item = (r, isPast) => el('div', { class: `res-item${isPast ? ' past' : ''}`, 'data-testid': isPast ? 'res-past' : 'res-upcoming' },
      el('div', {},
        el('strong', {}, r.roomName),
        el('div', {}, `${formatDate(r.date)} · ${hourLabel(r.start)} – ${hourLabel(r.end)}`),
      ),
      isPast ? '' : el('button', {
        class: 'btn btn-danger',
        type: 'button',
        onclick: async () => {
          if (!confirm(`Annuler la réservation « ${r.roomName} » du ${formatDate(r.date)} ?`)) return;
          try {
            await api('DELETE', `/api/reservations/${r.id}`);
            showAlert($('#alert'), 'Réservation annulée.', 'success');
            load();
          } catch (err) {
            showAlert($('#alert'), err.message);
          }
        },
      }, 'Annuler'),
    );
    const empty = (text) => el('p', { class: 'empty' }, text);
    $('#upcoming').replaceChildren(...(upcoming.length ? upcoming.map((r) => item(r, false)) : [empty('Aucune réservation à venir.')]));
    $('#past').replaceChildren(...(past.length ? past.map((r) => item(r, true)) : [empty('Aucune réservation passée.')]));
  }
  await load();
}

// --- Routage par page ---

(async () => {
  const page = document.body.dataset.page;
  if (page === 'login') return loginPage();
  if (page === 'register') return registerPage();
  const user = await currentUser();
  if (!user) return (location.href = '/');
  renderNav(user);
  if (page === 'rooms') return roomsPage(user);
  if (page === 'reservations') return reservationsPage();
})();
