

// ==================== CAFETERÍA APP - Nube en Tiempo Real (Firebase) ====================
// Sincronización instantánea entre Administrador y Trabajadores + Soporte Offline.

// ⚠️ PEGA AQUÍ TU CONFIGURACIÓN DE FIREBASE (Console > Configuración del proyecto > Tus apps)
const firebaseConfig = {
 apiKey: "AIzaSyBn2NxYxi2_HES7xT7aPNZIzJf5YYuEih4",
  authDomain: "cafeteria-la-familia.firebaseapp.com",
  projectId: "cafeteria-la-familia",
  storageBucket: "cafeteria-la-familia.firebasestorage.app",
  messagingSenderId: "677931751170",
  appId: "1:677931751170:web:56902d217bcb578f28941b",
  measurementId: "G-6CNP2642MZ"

};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// Habilitar caché offline nativa de Firestore
db.enablePersistence({ synchronizeTabs: true }).catch((err) => {
  console.warn('Persistencia offline:', err.code);
});

// Estado global en tiempo real
let currentUser = JSON.parse(localStorage.getItem('cafeteria_user') || 'null'); // { nombre, rol: 'admin'|'trabajador', id }
let currentScreen = 'home';
let currentParams = {};

// Caché reactiva sincronizada con la nube
const CACHE = {
  productos: [],
  personas: [],
  turnos: [],
  movimientos: [],
  dinero: [],
  config: {}
};

// ========== SINCRONIZACIÓN EN TIEMPO REAL ==========
function iniciarListenersTiempoReal() {
  const colecciones = ['productos', 'personas', 'turnos', 'movimientos', 'dinero'];

  colecciones.forEach(col => {
    db.collection(col).onSnapshot(snapshot => {
      CACHE[col] = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      // Refrescar pantalla actual automáticamente si no hay un modal abierto escribiendo datos
      if (!document.getElementById('modal-overlay') && currentUser) {
        renderCurrentScreenSilently();
      }
    }, err => {
      console.error('Error sincronizando ' + col, err);
    });
  });

  db.collection('config').onSnapshot(snapshot => {
    const cfg = {};
    snapshot.docs.forEach(doc => { cfg[doc.id] = doc.data().value; });
    CACHE.config = cfg;
  });
}

// ========== HELPERS DE BASE DE DATOS (FIRESTORE) ==========
async function getAll(store) {
  if (CACHE[store] && CACHE[store].length > 0) return [...CACHE[store]];
  const snap = await db.collection(store).get();
  const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  CACHE[store] = data;
  return data;
}

async function getById(store, id) {
  const strId = String(id);
  const cached = (CACHE[store] || []).find(item => String(item.id) === strId);
  if (cached) return { ...cached };
  const doc = await db.collection(store).doc(strId).get();
  return doc.exists ? { id: doc.id, ...doc.data() } : null;
}

async function add(store, data) {
  const payload = {
    ...data,
    usuarioRegistro: currentUser ? currentUser.nombre : 'Sistema',
    rolRegistro: currentUser ? currentUser.rol : 'sistema',
    timestampServidor: firebase.firestore.FieldValue.serverTimestamp()
  };
  const ref = await db.collection(store).add(payload);
  return ref.id;
}

async function put(store, data) {
  const { id, ...rest } = data;
  const payload = {
    ...rest,
    ultimaModificacionPor: currentUser ? currentUser.nombre : 'Sistema',
    ultimaModificacionFecha: new Date().toISOString()
  };
  await db.collection(store).doc(String(id)).set(payload, { merge: true });
  return id;
}

async function remove(store, id) {
  await db.collection(store).doc(String(id)).delete();
}

async function getConfig(key) {
  if (CACHE.config[key] !== undefined) return CACHE.config[key];
  const doc = await db.collection('config').doc(key).get();
  return doc.exists ? doc.data().value : null;
}

async function setConfig(key, value) {
  await db.collection('config').doc(key).set({ value });
  CACHE.config[key] = value;
}

// ========== SEED DATA ==========
const PRODUCTOS_SEED = [
  { nombre: 'Adria kraker', costo: 310, venta: 380 },
  { nombre: 'Amori', costo: 240, venta: 300 },
  { nombre: 'Agua 400', costo: 200, venta: 400 },
  { nombre: 'Agua 150', costo: 120, venta: 150 },
  { nombre: 'Agua 1 lt', costo: 150, venta: 200 },
  { nombre: 'Agua 500 ml', costo: 150, venta: 200 },
  { nombre: 'Alicante', costo: 170, venta: 250 },
  { nombre: 'Browni', costo: 140, venta: 180 },
  { nombre: 'Bibor', costo: 325, venta: 400 },
  { nombre: 'Ponke', costo: 120, venta: 150 },
  { nombre: 'Bipino 400', costo: 330, venta: 400 },
  { nombre: 'Bipino 360', costo: 300, venta: 360 },
  { nombre: 'Bombones 25', costo: 15, venta: 25 },
  { nombre: 'Bombones 50', costo: 35, venta: 50 },
  { nombre: 'Burger', costo: 750, venta: 1000 },
  { nombre: 'Caramelos 15', costo: 10, venta: 15 },
  { nombre: 'Caramelos 30', costo: 20, venta: 30 },
  { nombre: 'Chest', costo: 150, venta: 200 },
  { nombre: 'Chicle', costo: 35, venta: 50 },
  { nombre: 'Choco Gol', costo: 190, venta: 240 },
  { nombre: 'Choco Lop', costo: 150, venta: 180 },
  { nombre: 'Chupa Chupa 50', costo: 40, venta: 50 },
  { nombre: 'Chupa Chupa 35', costo: 12, venta: 35 },
  { nombre: 'Coconut', costo: 100, venta: 120 },
  { nombre: 'Creme bite', costo: 170, venta: 200 },
  { nombre: 'Crema de leche 80', costo: 65, venta: 80 },
  { nombre: 'Custard', costo: 215, venta: 250 },
  { nombre: 'Dulce Maria', costo: 340, venta: 400 },
  { nombre: 'Fofinho', costo: 200, venta: 240 },
  { nombre: 'Fultop', costo: 130, venta: 170 },
  { nombre: 'Galleta gloria', costo: 60, venta: 90 },
  { nombre: 'Galleta Hola', costo: 180, venta: 230 },
  { nombre: 'Galleta Manni', costo: 170, venta: 240 },
  { nombre: 'Galletas Pikini', costo: 130, venta: 180 },
  { nombre: 'Golozeta', costo: 60, venta: 80 },
  { nombre: 'Gustard', costo: 200, venta: 250 },
  { nombre: 'HELLO 200', costo: 150, venta: 200 },
  { nombre: 'Hero', costo: 260, venta: 320 },
  { nombre: 'Jugo', costo: 185, venta: 250 },
  { nombre: 'Jugo 600', costo: 400, venta: 600 },
  { nombre: 'Kreme', costo: 65, venta: 90 },
  { nombre: 'Lamore', costo: 300, venta: 400 },
  { nombre: 'Pelly', costo: 400, venta: 500 },
  { nombre: 'Troyanas', costo: 350, venta: 450 },
  { nombre: 'Marianitas', costo: 220, venta: 280 },
  { nombre: 'Sauris', costo: 200, venta: 250 },
  { nombre: 'Odisea', costo: 60, venta: 80 },
  { nombre: 'Café', costo: 50, venta: 100 },
  { nombre: 'Refresco Pomo', costo: 200, venta: 300 },
];

const PERSONAS_SEED = [
  { nombre: 'Jose', color: '#0d9488' },
  { nombre: 'Aniuska', color: '#7c3aed' },
];

async function seedIfEmpty() {
  const prodsSnap = await db.collection('productos').limit(1).get();
  if (prodsSnap.empty) {
    const batch = db.batch();
    PRODUCTOS_SEED.forEach(p => {
      const ref = db.collection('productos').doc();
      batch.set(ref, { ...p, stock: 0, activo: true });
    });
    await batch.commit();
  }

  const persSnap = await db.collection('personas').limit(1).get();
  if (persSnap.empty) {
    const batch = db.batch();
    PERSONAS_SEED.forEach(p => {
      const ref = db.collection('personas').doc();
      batch.set(ref, p);
    });
    await batch.commit();
  }

  const pin = await getConfig('admin_pin');
  if (!pin) {
    await setConfig('admin_pin', '1234'); // PIN inicial por defecto
  }
}

// ========== CONTROL DE ACCESO (ADMIN VS TRABAJADOR) ==========
function esAdmin() {
  return currentUser && currentUser.rol === 'admin';
}

function actualizarBadgeUsuario() {
  const badge = $('#user-badge');
  if (!badge) return;
  if (!currentUser) {
    badge.innerHTML = '<span>👤 Seleccionar</span>';
  } else if (currentUser.rol === 'admin') {
    badge.innerHTML = `<span>👑 Admin</span>`;
    badge.className = 'text-xs bg-amber-500 text-slate-900 font-bold px-2.5 py-1 rounded-full flex items-center gap-1';
  } else {
    badge.innerHTML = `<span>👤 ${currentUser.nombre}</span>`;
    badge.className = 'text-xs bg-brand-900/80 text-white px-2.5 py-1 rounded-full font-medium flex items-center gap-1';
  }
}

function cambiarUsuario() {
  currentUser = null;
  localStorage.removeItem('cafeteria_user');
  actualizarBadgeUsuario();
  mostrarPantallaLogin();
}

async function mostrarPantallaLogin() {
  const personas = await getAll('personas');
  const main = $('#main');
  $('#header-subtitle').textContent = 'Identificación de usuario';

  main.innerHTML = `
    <div class="p-5 space-y-6">
      <div class="text-center pt-4">
        <div class="w-16 h-16 bg-brand-100 text-brand-700 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-3">☕</div>
        <h2 class="text-xl font-bold text-slate-800">¿Quién está usando la app?</h2>
        <p class="text-xs text-slate-500 mt-1">Todos los movimientos quedarán registrados con tu nombre en la nube</p>
      </div>

      <!-- Acceso Administrador -->
      <div class="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-3">
        <div class="flex items-center gap-2">
          <span class="text-xl">👑</span>
          <div>
            <h3 class="font-bold text-amber-900">Administrador / Dueña</h3>
            <p class="text-xs text-amber-700">Control total, auditoría, precios y borrado</p>
          </div>
        </div>
        <div class="flex gap-2">
          <input id="login-admin-pin" type="password" inputmode="numeric" placeholder="PIN (ej. 1234)" class="flex-1 border border-amber-300 bg-white rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-amber-500">
          <button onclick="iniciarComoAdmin()" class="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-4 py-2.5 rounded-xl text-sm">
            Entrar
          </button>
        </div>
      </div>

      <!-- Acceso Trabajadores -->
      <div class="space-y-2">
        <h3 class="text-sm font-semibold text-slate-600">Trabajadores en turno</h3>
        ${personas.map(p => `
          <button onclick="iniciarComoTrabajador('${p.id}', '${p.nombre}')" class="w-full bg-white hover:bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-between transition">
            <div class="flex items-center gap-3">
              <span class="w-3.5 h-3.5 rounded-full" style="background:${p.color}"></span>
              <span class="font-semibold text-slate-800">${p.nombre}</span>
            </div>
            <span class="text-xs text-brand-700 font-medium">Ingresar →</span>
          </button>
        `).join('')}
      </div>
    </div>
  `;
}

async function iniciarComoAdmin() {
  const pinIngresado = $('#login-admin-pin')?.value.trim();
  const pinReal = (await getConfig('admin_pin')) || '1234';
  if (pinIngresado !== String(pinReal)) {
    return toast('PIN de administrador incorrecto', 'error');
  }
  currentUser = { nombre: 'Administradora', rol: 'admin', id: 'admin' };
  localStorage.setItem('cafeteria_user', JSON.stringify(currentUser));
  actualizarBadgeUsuario();
  toast('Bienvenida, Administradora');
  navigate('home');
}

function iniciarComoTrabajador(id, nombre) {
  currentUser = { nombre, rol: 'trabajador', id };
  localStorage.setItem('cafeteria_user', JSON.stringify(currentUser));
  actualizarBadgeUsuario();
  toast(`Hola, ${nombre}`);
  navigate('home');
}

// ========== UI HELPERS ==========
function $(sel) { return document.querySelector(sel); }
function $$(sel) { return document.querySelectorAll(sel); }

function toast(msg, type = 'ok') {
  const el = $('#toast');
  el.textContent = msg;
  el.className = `fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg text-white text-sm font-medium shadow-lg ${type === 'ok' ? 'bg-brand-600' : 'bg-red-500'}`;
  el.classList.remove('hidden');
  setTimeout(() => el.classList.add('hidden'), 2500);
}

function formatMoney(n) {
  return new Intl.NumberFormat('es-CU', { style: 'decimal', maximumFractionDigits: 0 }).format(n || 0) + ' CUP';
}

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function formatHora(isoStr) {
  if (!isoStr) return '';
  try {
    return new Date(isoStr).toLocaleTimeString('es-CU', { hour: '2-digit', minute: '2-digit' });
  } catch { return ''; }
}

// ========== NAVIGATION ==========
function setActiveNav(screen) {
  $$('.nav-btn').forEach(btn => {
    const isActive = btn.dataset.screen === screen;
    btn.classList.toggle('text-brand-700', isActive);
    btn.classList.toggle('text-slate-400', !isActive);
  });
}

async function navigate(screen, params = {}) {
  if (!currentUser) {
    return mostrarPantallaLogin();
  }
  currentScreen = screen;
  currentParams = params;
  setActiveNav(screen);
  const main = $('#main');
  main.innerHTML = '<div class="flex justify-center py-20"><div class="animate-spin h-8 w-8 border-4 border-brand-500 border-t-transparent rounded-full"></div></div>';

  const titles = {
    home: 'Inicio',
    turno: 'Parte de Turno',
    almacen: 'Almacén',
    dinero: 'Dinero',
    mas: 'Más',
    productos: 'Productos',
    personas: 'Personas',
    nuevoTurno: 'Nuevo Turno',
    verTurno: 'Detalle Turno',
    parte: 'Parte Generado'
  };
  $('#header-subtitle').textContent = titles[screen] || screen;

  await renderCurrentScreenSilently();
}

async function renderCurrentScreenSilently() {
  if (!currentUser) return;
  switch (currentScreen) {
    case 'home': await renderHome(); break;
    case 'turno': await renderTurnos(); break;
    case 'almacen': await renderAlmacen(); break;
    case 'dinero': await renderDinero(); break;
    case 'mas': await renderMas(); break;
    case 'productos': await renderProductos(); break;
    case 'personas': await renderPersonas(); break;
    case 'nuevoTurno': await renderNuevoTurno(); break;
    case 'verTurno': await renderVerTurno(currentParams.id); break;
    case 'parte': await renderParte(currentParams.id); break;
  }
}

// ========== SCREENS ==========
async function renderHome() {
  const turnos = await getAll('turnos');
  const abiertos = turnos.filter(t => t.estado === 'abierto');
  const cerrados = turnos.filter(t => t.estado === 'cerrado')
    .sort((a,b) => (b.cerrado || b.fecha).localeCompare(a.cerrado || a.fecha))
    .slice(0, 5);
  const prods = await getAll('productos');
  const stockBajo = prods.filter(p => (p.stock || 0) > 0 && (p.stock || 0) < 5).length;

  // Últimos movimientos globales para vista rápida de administración
  const movsRecientes = (await getAll('movimientos'))
    .sort((a, b) => (b.creado || '').localeCompare(a.creado || ''))
    .slice(0, 5);

  const main = $('#main');
  main.innerHTML = `
    <div class="p-4 space-y-4">
      <div class="bg-gradient-to-br from-brand-600 to-brand-800 rounded-2xl p-5 text-white">
        <div class="flex justify-between items-start">
          <div>
            <p class="text-brand-100 text-sm">Hoy · ${new Date().toLocaleDateString('es-CU', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
            <h2 class="text-2xl font-bold mt-1">Hola, ${currentUser.nombre}</h2>
          </div>
          <span class="text-[10px] uppercase tracking-wider bg-white/20 px-2 py-1 rounded-md">
            ${esAdmin() ? 'Modo Admin' : 'Trabajador'}
          </span>
        </div>
        <div class="mt-4 grid grid-cols-2 gap-3">
          <div class="bg-white/15 rounded-xl p-3">
            <p class="text-xs text-brand-100">Turnos abiertos</p>
            <p class="text-2xl font-bold">${abiertos.length}</p>
          </div>
          <div class="bg-white/15 rounded-xl p-3">
            <p class="text-xs text-brand-100">Productos stock bajo</p>
            <p class="text-2xl font-bold">${stockBajo}</p>
          </div>
        </div>
      </div>

      ${abiertos.length > 0 ? `
        <div>
          <h3 class="font-semibold text-slate-700 mb-2">Turnos en curso (En vivo)</h3>
          <div class="space-y-2">
            ${abiertos.map(t => `
              <button onclick="navigate('verTurno', {id: '${t.id}'})" class="w-full text-left bg-amber-50 border border-amber-200 rounded-xl p-4 flex justify-between items-center">
                <div>
                  <p class="font-medium text-amber-900">${t.nombre || 'Turno ' + t.fecha}</p>
                  <p class="text-xs text-amber-700">${t.personas?.map(p => p.nombre).join(' · ') || ''}</p>
                  ${t.usuarioRegistro ? `<p class="text-[10px] text-amber-600 mt-0.5">Abierto por: ${t.usuarioRegistro}</p>` : ''}
                </div>
                <span class="text-xs bg-amber-200 text-amber-800 px-2 py-1 rounded-full">Abierto</span>
              </button>
            `).join('')}
          </div>
        </div>
      ` : `
        <button onclick="navigate('nuevoTurno')" class="w-full bg-brand-600 hover:bg-brand-700 text-white font-semibold py-4 rounded-xl flex items-center justify-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>
          Iniciar nuevo turno
        </button>
      `}

      ${esAdmin() && movsRecientes.length > 0 ? `
        <div>
          <div class="flex justify-between items-center mb-2">
            <h3 class="font-semibold text-slate-700">Actividad reciente en almacén</h3>
            <button onclick="verHistorialInventario()" class="text-xs text-brand-700 font-medium">Ver todo</button>
          </div>
          <div class="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            ${movsRecientes.map(m => `
              <div class="p-2.5 flex justify-between items-center text-xs">
                <div>
                  <p class="font-medium text-slate-800">${m.productoNombre} <span class="text-slate-400">(${m.motivo || m.tipo})</span></p>
                  <p class="text-[11px] text-slate-500">Por: <strong>${m.usuarioRegistro || 'N/A'}</strong> · ${m.fecha} ${formatHora(m.creado)}</p>
                </div>
                <span class="font-bold ${m.tipo === 'entrada' ? 'text-emerald-600' : m.tipo === 'salida' ? 'text-red-600' : 'text-slate-600'}">
                  ${m.tipo === 'entrada' ? '+' : m.tipo === 'salida' ? '−' : '→'}${m.cantidad}
                </span>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      ${cerrados.length > 0 ? `
        <div>
          <h3 class="font-semibold text-slate-700 mb-2">Últimos partes</h3>
          <div class="space-y-2">
            ${cerrados.map(t => `
              <button onclick="navigate('parte', {id: '${t.id}'})" class="w-full text-left bg-white border border-slate-200 rounded-xl p-3 flex justify-between items-center">
                <div>
                  <p class="font-medium">${t.nombre || t.fecha}</p>
                  <p class="text-xs text-slate-500">Venta: ${formatMoney(t.resumen?.ventaTotal || 0)}</p>
                </div>
                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/></svg>
              </button>
            `).join('')}
          </div>
        </div>
      ` : ''}
    </div>
  `;
}

async function renderTurnos() {
  const turnos = (await getAll('turnos')).sort((a, b) => (b.fecha || '').localeCompare(a.fecha || '') || (b.creado || '').localeCompare(a.creado || ''));
  const main = $('#main');
  main.innerHTML = `
    <div class="p-4 space-y-3">
      <button onclick="navigate('nuevoTurno')" class="w-full bg-brand-600 text-white font-semibold py-3 rounded-xl">
        + Nuevo Turno
      </button>
      ${turnos.length === 0 ? '<p class="text-center text-slate-500 py-10">No hay turnos aún</p>' : ''}
      ${turnos.map(t => `
        <button onclick="navigate('${t.estado === 'abierto' ? 'verTurno' : 'parte'}', {id: '${t.id}'})"
          class="w-full text-left bg-white border rounded-xl p-4 flex justify-between items-center ${t.estado === 'abierto' ? 'border-amber-300 bg-amber-50' : 'border-slate-200'}">
          <div>
            <p class="font-medium">${t.nombre || 'Turno ' + t.fecha}</p>
            <p class="text-xs text-slate-500">${t.personas?.map(p => p.nombre).join(', ') || '—'}</p>
            ${t.usuarioRegistro ? `<p class="text-[10px] text-slate-400 mt-0.5">Iniciado por: ${t.usuarioRegistro}</p>` : ''}
          </div>
          <span class="text-xs px-2 py-1 rounded-full ${t.estado === 'abierto' ? 'bg-amber-200 text-amber-800' : 'bg-slate-100 text-slate-600'}">
            ${t.estado === 'abierto' ? 'Abierto' : 'Cerrado'}
          </span>
        </button>
      `).join('')}
    </div>
  `;
}

async function renderNuevoTurno() {
  const personas = await getAll('personas');
  const main = $('#main');
  main.innerHTML = `
    <div class="p-4 space-y-4">
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1">Nombre del turno (opcional)</label>
        <input id="turno-nombre" type="text" placeholder="Ej: Turno mañana" class="w-full border border-slate-300 rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-brand-500 outline-none">
      </div>
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1">Fecha</label>
        <input id="turno-fecha" type="date" value="${todayStr()}" class="w-full border border-slate-300 rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-brand-500 outline-none">
      </div>
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-2">Personas que trabajan</label>
        <div class="space-y-2">
          ${personas.map(p => `
            <label class="flex items-center gap-3 bg-white border border-slate-200 rounded-lg p-3 cursor-pointer">
              <input type="checkbox" name="persona" value="${p.id}" class="w-5 h-5 text-brand-600 rounded" checked>
              <span class="font-medium" style="color:${p.color}">${p.nombre}</span>
            </label>
          `).join('')}
        </div>
      </div>
      <button onclick="crearTurno()" class="w-full bg-brand-600 hover:bg-brand-700 text-white font-semibold py-3.5 rounded-xl">
        Crear y abrir turno
      </button>
    </div>
  `;
}

async function crearTurno() {
  const nombre = $('#turno-nombre').value.trim();
  const fecha = $('#turno-fecha').value;
  const checks = $$('input[name=persona]:checked');
  if (checks.length === 0) return toast('Selecciona al menos una persona', 'error');

  const personas = [];
  for (const c of checks) {
    const p = await getById('personas', c.value);
    if (p) personas.push({ id: p.id, nombre: p.nombre, color: p.color });
  }

  const productos = await getAll('productos');
  const lineas = productos.filter(p => p.activo !== false).map(p => ({
    productoId: p.id,
    nombre: p.nombre,
    costo: p.costo,
    venta: p.venta,
    inicio: p.stock || 0,
    entregas: {},
    ventas: {},
    devoluciones: {}
  }));

  const id = await add('turnos', {
    nombre: nombre || `Turno ${fecha}`,
    fecha,
    estado: 'abierto',
    personas,
    lineas,
    historialAcciones: [],
    creado: new Date().toISOString()
  });

  toast('Turno creado en la nube');
  navigate('verTurno', { id });
}

async function renderVerTurno(id) {
  const turno = await getById('turnos', id);
  if (!turno) return navigate('turno');

  const acciones = (turno.historialAcciones || []).slice().reverse();

  const main = $('#main');
  main.innerHTML = `
    <div class="p-4 space-y-4">
      <div class="flex items-center justify-between">
        <div>
          <h2 class="font-bold text-lg">${turno.nombre}</h2>
          <p class="text-sm text-slate-500">${turno.fecha} · ${turno.personas.map(p => p.nombre).join(', ')}</p>
        </div>
        <span class="text-xs bg-amber-200 text-amber-800 px-2 py-1 rounded-full">Abierto</span>
      </div>

      <div class="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        <button onclick="showEntrega('${id}')" class="shrink-0 bg-brand-600 text-white text-sm font-medium px-4 py-2 rounded-lg">Entregar</button>
        <button onclick="showVenta('${id}')" class="shrink-0 bg-emerald-600 text-white text-sm font-medium px-4 py-2 rounded-lg">Registrar venta</button>
        <button onclick="cerrarTurno('${id}')" class="shrink-0 bg-slate-700 text-white text-sm font-medium px-4 py-2 rounded-lg">Cerrar turno</button>
      </div>

      <div class="space-y-2">
        <h3 class="font-semibold text-slate-700">Productos en el turno</h3>
        ${turno.lineas.filter(l => l.inicio > 0 || Object.values(l.entregas||{}).some(v=>v>0) || Object.values(l.ventas||{}).some(v=>v>0)).length === 0
          ? '<p class="text-sm text-slate-500">Aún no hay movimientos. Usa "Entregar" para empezar.</p>'
          : ''}
        ${turno.lineas.map((l) => {
          const totalEntregado = Object.values(l.entregas || {}).reduce((a,b)=>a+b,0);
          const totalVendido = Object.values(l.ventas || {}).reduce((a,b)=>a+b,0);
          const restante = l.inicio + totalEntregado - totalVendido;
          if (l.inicio === 0 && totalEntregado === 0 && totalVendido === 0) return '';
          return `
            <div class="bg-white border border-slate-200 rounded-xl p-3">
              <div class="flex justify-between items-start">
                <div>
                  <p class="font-medium">${l.nombre}</p>
                  <p class="text-xs text-slate-500">Costo ${l.costo} · Venta ${l.venta}</p>
                </div>
                <div class="text-right text-sm">
                  <p>Restante: <strong>${restante}</strong></p>
                  <p class="text-xs text-slate-500">Vend: ${totalVendido}</p>
                </div>
              </div>
              <div class="mt-2 flex flex-wrap gap-1">
                ${turno.personas.map(p => {
                  const e = (l.entregas||{})[p.id] || 0;
                  const v = (l.ventas||{})[p.id] || 0;
                  if (e === 0 && v === 0) return '';
                  return `<span class="text-[10px] px-1.5 py-0.5 rounded" style="background:${p.color}22;color:${p.color}">${p.nombre}: E${e}/V${v}</span>`;
                }).join('')}
              </div>
            </div>
          `;
        }).join('')}
      </div>

      ${acciones.length > 0 ? `
        <div class="pt-2">
          <h3 class="font-semibold text-slate-700 text-sm mb-2">Bitácora de cambios en este turno</h3>
          <div class="bg-slate-50 border border-slate-200 rounded-xl divide-y divide-slate-200 max-h-48 overflow-y-auto">
            ${acciones.map(a => `
              <div class="p-2.5 text-xs flex justify-between items-center">
                <div>
                  <span class="font-semibold ${a.tipo === 'entrega' ? 'text-brand-700' : 'text-emerald-700'}">
                    ${a.tipo === 'entrega' ? 'Entrega' : 'Venta'}
                  </span>: ${a.cantidad} × ${a.productoNombre} (a ${a.personaNombre})
                  <p class="text-[10px] text-slate-500">Registrado por: <strong>${a.registradoPor}</strong></p>
                </div>
                <span class="text-[10px] text-slate-400">${formatHora(a.fecha)}</span>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}
    </div>
  `;
}

// Modal helpers for entrega / venta
function showEntrega(turnoId) {
  showMovimientoModal(turnoId, 'entrega');
}
function showVenta(turnoId) {
  showMovimientoModal(turnoId, 'venta');
}

async function showMovimientoModal(turnoId, tipo) {
  const turno = await getById('turnos', turnoId);
  const productos = (await getAll('productos')).sort((a,b) => a.nombre.localeCompare(b.nombre));
  const titulo = tipo === 'entrega' ? 'Entregar mercancía' : 'Registrar venta';

  const overlay = document.createElement('div');
  overlay.id = 'modal-overlay';
  overlay.className = 'fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center';
  overlay.innerHTML = `
    <div class="bg-white w-full max-w-lg rounded-t-2xl sm:rounded-2xl max-h-[85vh] flex flex-col">
      <div class="p-4 border-b flex justify-between items-center">
        <h3 class="font-bold text-lg">${titulo}</h3>
        <button onclick="document.getElementById('modal-overlay').remove()" class="text-slate-400 text-2xl leading-none">&times;</button>
      </div>
      <div class="p-4 overflow-y-auto flex-1 space-y-3">
        <div>
          <label class="text-sm font-medium">Persona</label>
          <select id="mov-persona" class="w-full mt-1 border rounded-lg px-3 py-2.5">
            ${turno.personas.map(p => `<option value="${p.id}" ${currentUser.id === p.id ? 'selected' : ''}>${p.nombre}</option>`).join('')}
          </select>
        </div>
        <div>
          <div class="flex justify-between items-center">
            <label class="text-sm font-medium">Producto</label>
            ${esAdmin() ? `<button type="button" onclick="agregarProductoRapido('${turnoId}', '${tipo}')" class="text-xs text-brand-700 font-medium">+ Nuevo producto</button>` : ''}
          </div>
          <select id="mov-producto" class="w-full mt-1 border rounded-lg px-3 py-2.5">
            ${productos.filter(p => p.activo !== false).map(p => `<option value="${p.id}">${p.nombre} (stock ${p.stock||0})</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="text-sm font-medium">Cantidad</label>
          <input id="mov-cantidad" type="number" min="1" value="1" class="w-full mt-1 border rounded-lg px-3 py-2.5 text-lg">
        </div>
      </div>
      <div class="p-4 border-t">
        <button onclick="guardarMovimiento('${turnoId}', '${tipo}')" class="w-full bg-brand-600 text-white font-semibold py-3 rounded-xl">
          Guardar
        </button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
}

async function agregarProductoRapido(turnoId, tipo) {
  document.getElementById('modal-overlay')?.remove();

  const overlay = document.createElement('div');
  overlay.id = 'modal-overlay';
  overlay.className = 'fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center';
  overlay.innerHTML = `
    <div class="bg-white w-full max-w-lg rounded-t-2xl sm:rounded-2xl p-5 space-y-4">
      <h3 class="font-bold text-lg">Nuevo producto rápido</h3>
      <div>
        <label class="text-sm font-medium">Nombre *</label>
        <input id="rapido-nombre" type="text" placeholder="Nombre del producto" class="w-full mt-1 border rounded-lg px-3 py-2.5">
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="text-sm font-medium">Costo *</label>
          <input id="rapido-costo" type="number" min="0" class="w-full mt-1 border rounded-lg px-3 py-2.5">
        </div>
        <div>
          <label class="text-sm font-medium">Venta *</label>
          <input id="rapido-venta" type="number" min="0" class="w-full mt-1 border rounded-lg px-3 py-2.5">
        </div>
      </div>
      <div>
        <label class="text-sm font-medium">Stock actual</label>
        <input id="rapido-stock" type="number" min="0" value="0" class="w-full mt-1 border rounded-lg px-3 py-2.5">
      </div>
      <div class="flex gap-2">
        <button onclick="document.getElementById('modal-overlay').remove(); showMovimientoModal('${turnoId}', '${tipo}')" class="flex-1 border py-3 rounded-xl">Cancelar</button>
        <button onclick="guardarProductoRapido('${turnoId}', '${tipo}')" class="flex-1 bg-brand-600 text-white font-semibold py-3 rounded-xl">Agregar</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  setTimeout(() => $('#rapido-nombre')?.focus(), 100);
}

async function guardarProductoRapido(turnoId, tipo) {
  const nombre = $('#rapido-nombre').value.trim();
  const costo = Number($('#rapido-costo').value);
  const venta = Number($('#rapido-venta').value);
  const stock = Number($('#rapido-stock').value) || 0;

  if (!nombre) return toast('Escribe el nombre', 'error');
  if (isNaN(costo) || costo < 0) return toast('Costo inválido', 'error');
  if (isNaN(venta) || venta < 0) return toast('Venta inválida', 'error');

  const newId = await add('productos', { nombre, costo, venta, stock, activo: true });

  const turno = await getById('turnos', turnoId);
  if (turno && turno.estado === 'abierto') {
    turno.lineas.push({
      productoId: newId,
      nombre,
      costo,
      venta,
      inicio: stock,
      entregas: {},
      ventas: {},
      devoluciones: {}
    });
    await put('turnos', turno);
  }

  document.getElementById('modal-overlay')?.remove();
  toast('Producto agregado');
  showMovimientoModal(turnoId, tipo);
}

async function guardarMovimiento(turnoId, tipo) {
  const personaId = $('#mov-persona').value;
  const productoId = $('#mov-producto').value;
  const cantidad = Number($('#mov-cantidad').value);
  if (!cantidad || cantidad < 1) return toast('Cantidad inválida', 'error');

  const turno = await getById('turnos', turnoId);
  const personaObj = turno.personas.find(p => String(p.id) === String(personaId));
  let linea = turno.lineas.find(l => String(l.productoId) === String(productoId));

  if (!linea) {
    const prod = await getById('productos', productoId);
    if (!prod) return toast('Producto no encontrado', 'error');
    linea = {
      productoId: prod.id,
      nombre: prod.nombre,
      costo: prod.costo,
      venta: prod.venta,
      inicio: prod.stock || 0,
      entregas: {},
      ventas: {},
      devoluciones: {}
    };
    turno.lineas.push(linea);
  }

  if (tipo === 'entrega') {
    linea.entregas = linea.entregas || {};
    linea.entregas[personaId] = (linea.entregas[personaId] || 0) + cantidad;
    const prod = await getById('productos', productoId);
    if (prod) {
      const stockAnterior = prod.stock || 0;
      prod.stock = Math.max(0, stockAnterior - cantidad);
      await put('productos', prod);
      await add('movimientos', {
        tipo: 'salida',
        productoId: prod.id,
        productoNombre: prod.nombre,
        cantidad,
        stockAnterior,
        stockNuevo: prod.stock,
        motivo: `Entrega a turno (${personaObj?.nombre || ''})`,
        nota: turno.nombre,
        fecha: todayStr(),
        creado: new Date().toISOString()
      });
    }
  } else {
    linea.ventas = linea.ventas || {};
    linea.ventas[personaId] = (linea.ventas[personaId] || 0) + cantidad;
  }

  turno.historialAcciones = turno.historialAcciones || [];
  turno.historialAcciones.push({
    tipo,
    productoNombre: linea.nombre,
    cantidad,
    personaNombre: personaObj?.nombre || 'Trabajador',
    registradoPor: currentUser.nombre,
    fecha: new Date().toISOString()
  });

  await put('turnos', turno);
  document.getElementById('modal-overlay')?.remove();
  toast(tipo === 'entrega' ? 'Entrega registrada' : 'Venta registrada');
  navigate('verTurno', { id: turnoId });
}

async function cerrarTurno(id) {
  if (!confirm('¿Cerrar este turno y generar el parte?')) return;
  const turno = await getById('turnos', id);

  let inversion = 0, ventaTotal = 0, comision = 0, unidadesVendidas = 0;
  const detalle = [];

  for (const l of turno.lineas) {
    const vendido = Object.values(l.ventas || {}).reduce((a,b)=>a+b, 0);
    if (vendido === 0) continue;
    const inv = vendido * l.costo;
    const vt = vendido * l.venta;
    const com = Math.ceil(vendido * 0.15);
    inversion += inv;
    ventaTotal += vt;
    comision += com * l.venta;
    unidadesVendidas += vendido;
    detalle.push({
      nombre: l.nombre,
      vendido,
      costo: l.costo,
      venta: l.venta,
      inversion: inv,
      ventaTotal: vt,
      comisionUnidades: com
    });
  }

  turno.estado = 'cerrado';
  turno.cerrado = new Date().toISOString();
  turno.cerradoPor = currentUser.nombre;
  turno.resumen = {
    inversion,
    ventaTotal,
    gananciaBruta: ventaTotal - inversion,
    comision,
    unidadesVendidas,
    detalle
  };
  await put('turnos', turno);
  toast('Turno cerrado · Parte generado');
  navigate('parte', { id });
}

async function renderParte(id) {
  const turno = await getById('turnos', id);
  if (!turno || !turno.resumen) return navigate('turno');

  const r = turno.resumen;
  const main = $('#main');
  main.innerHTML = `
    <div class="p-4 space-y-4 no-print">
      <div class="bg-brand-700 text-white rounded-2xl p-5">
        <p class="text-brand-100 text-sm">Parte de Turno</p>
        <h2 class="text-xl font-bold">${turno.nombre}</h2>
        <p class="text-sm text-brand-100 mt-1">${turno.fecha} · ${turno.personas.map(p=>p.nombre).join(' · ')}</p>
        ${turno.cerradoPor ? `<p class="text-xs text-brand-200 mt-1">Cerrado por: ${turno.cerradoPor}</p>` : ''}
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div class="bg-white border rounded-xl p-3">
          <p class="text-xs text-slate-500">Venta Total</p>
          <p class="text-lg font-bold text-brand-700">${formatMoney(r.ventaTotal)}</p>
        </div>
        <div class="bg-white border rounded-xl p-3">
          <p class="text-xs text-slate-500">Inversión</p>
          <p class="text-lg font-bold">${formatMoney(r.inversion)}</p>
        </div>
        <div class="bg-white border rounded-xl p-3">
          <p class="text-xs text-slate-500">Ganancia bruta</p>
          <p class="text-lg font-bold text-emerald-600">${formatMoney(r.gananciaBruta)}</p>
        </div>
        <div class="bg-white border rounded-xl p-3">
          <p class="text-xs text-slate-500">Unidades vendidas</p>
          <p class="text-lg font-bold">${r.unidadesVendidas}</p>
        </div>
      </div>

      <div>
        <h3 class="font-semibold mb-2">Detalle por producto</h3>
        <div class="space-y-2">
          ${r.detalle.map(d => `
            <div class="bg-white border border-slate-200 rounded-xl p-3 text-sm">
              <div class="flex justify-between font-medium">
                <span>${d.nombre}</span>
                <span>${d.vendido} uds</span>
              </div>
              <div class="flex justify-between text-xs text-slate-500 mt-1">
                <span>Inv: ${formatMoney(d.inversion)}</span>
                <span>Venta: ${formatMoney(d.ventaTotal)}</span>
              </div>
            </div>
          `).join('') || '<p class="text-slate-500 text-sm">Sin ventas registradas</p>'}
        </div>
      </div>

      <div class="space-y-2">
        <button onclick="mostrarOpcionesImpresion('${id}')" class="w-full bg-brand-600 text-white font-semibold py-3.5 rounded-xl flex items-center justify-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"/></svg>
          Imprimir / Guardar PDF
        </button>
        <button onclick="imprimirRapido('${id}', 'completo')" class="w-full border border-brand-600 text-brand-700 font-medium py-2.5 rounded-xl text-sm">
          Impresión rápida (completo)
        </button>
      </div>
      <button onclick="navigate('turno')" class="w-full text-brand-700 py-2 font-medium">Volver a turnos</button>
    </div>

    <div id="print-area" class="print-only"></div>
  `;
}

async function mostrarOpcionesImpresion(turnoId) {
  const turno = await getById('turnos', turnoId);
  if (!turno) return;

  const overlay = document.createElement('div');
  overlay.id = 'modal-overlay';
  overlay.className = 'fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center';
  overlay.innerHTML = `
    <div class="bg-white w-full max-w-lg rounded-t-2xl sm:rounded-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto">
      <div class="flex justify-between items-center">
        <h3 class="font-bold text-lg">Opciones de impresión</h3>
        <button onclick="document.getElementById('modal-overlay').remove()" class="text-slate-400 text-2xl leading-none">&times;</button>
      </div>

      <div>
        <label class="text-sm font-medium text-slate-700">Tipo de parte</label>
        <div class="mt-2 space-y-2">
          <label class="flex items-center gap-3 p-3 border rounded-xl cursor-pointer hover:bg-slate-50">
            <input type="radio" name="tipo-parte" value="completo" checked class="w-4 h-4 text-brand-600">
            <div>
              <p class="font-medium text-sm">Completo</p>
              <p class="text-xs text-slate-500">Totales + detalle de productos + firmas</p>
            </div>
          </label>
          <label class="flex items-center gap-3 p-3 border rounded-xl cursor-pointer hover:bg-slate-50">
            <input type="radio" name="tipo-parte" value="detallado" class="w-4 h-4 text-brand-600">
            <div>
              <p class="font-medium text-sm">Detallado por persona</p>
              <p class="text-xs text-slate-500">Incluye desglose de ventas de cada trabajador</p>
            </div>
          </label>
          <label class="flex items-center gap-3 p-3 border rounded-xl cursor-pointer hover:bg-slate-50">
            <input type="radio" name="tipo-parte" value="resumido" class="w-4 h-4 text-brand-600">
            <div>
              <p class="font-medium text-sm">Resumido</p>
              <p class="text-xs text-slate-500">Solo totales (ideal para archivo rápido)</p>
            </div>
          </label>
        </div>
      </div>

      <div>
        <label class="text-sm font-medium text-slate-700 mb-2 block">Incluir en el parte</label>
        <div class="space-y-2">
          <label class="flex items-center gap-3">
            <input type="checkbox" id="opt-firmas" checked class="w-4 h-4 rounded text-brand-600">
            <span class="text-sm">Espacios para firmas</span>
          </label>
          <label class="flex items-center gap-3">
            <input type="checkbox" id="opt-fecha-gen" checked class="w-4 h-4 rounded text-brand-600">
            <span class="text-sm">Fecha y hora de generación</span>
          </label>
          <label class="flex items-center gap-3">
            <input type="checkbox" id="opt-notas" class="w-4 h-4 rounded text-brand-600">
            <span class="text-sm">Espacio para notas / observaciones</span>
          </label>
        </div>
      </div>

      <div>
        <label class="text-sm font-medium text-slate-700">Orientación del papel</label>
        <select id="opt-orientacion" class="w-full mt-1 border rounded-lg px-3 py-2.5">
          <option value="portrait">Vertical (carta normal)</option>
          <option value="landscape">Horizontal</option>
        </select>
      </div>

      <div class="flex gap-2 pt-2">
        <button onclick="document.getElementById('modal-overlay').remove()" class="flex-1 border py-3 rounded-xl font-medium">Cancelar</button>
        <button onclick="ejecutarImpresion('${turnoId}')" class="flex-1 bg-brand-600 text-white font-semibold py-3 rounded-xl">
          Imprimir
        </button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
}

async function ejecutarImpresion(turnoId) {
  const tipo = document.querySelector('input[name="tipo-parte"]:checked')?.value || 'completo';
  const firmas = $('#opt-firmas')?.checked ?? true;
  const fechaGen = $('#opt-fecha-gen')?.checked ?? true;
  const notas = $('#opt-notas')?.checked ?? false;
  const orientacion = $('#opt-orientacion')?.value || 'portrait';

  document.getElementById('modal-overlay')?.remove();
  await generarHTMLImpresion(turnoId, { tipo, firmas, fechaGen, notas, orientacion });
  window.print();
}

async function imprimirRapido(turnoId, tipo = 'completo') {
  await generarHTMLImpresion(turnoId, { tipo, firmas: true, fechaGen: true, notas: false, orientacion: 'portrait' });
  window.print();
}

async function generarHTMLImpresion(turnoId, opts) {
  const turno = await getById('turnos', turnoId);
  if (!turno || !turno.resumen) return;

  const r = turno.resumen;
  const { tipo, firmas, fechaGen, notas, orientacion } = opts;

  let styleEl = document.getElementById('print-orientation-style');
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = 'print-orientation-style';
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = `@media print { @page { size: letter ${orientacion}; margin: 1.2cm; } }`;

  let desglosePersonasHTML = '';
  if (tipo === 'detallado') {
    const porPersona = {};
    turno.personas.forEach(p => { porPersona[p.id] = { nombre: p.nombre, items: [], totalVenta: 0, totalUds: 0 }; });

    for (const l of turno.lineas) {
      for (const [pid, cant] of Object.entries(l.ventas || {})) {
        if (cant > 0 && porPersona[pid]) {
          const ventaLinea = cant * l.venta;
          porPersona[pid].items.push({ nombre: l.nombre, cant, ventaUnit: l.venta, total: ventaLinea });
          porPersona[pid].totalVenta += ventaLinea;
          porPersona[pid].totalUds += cant;
        }
      }
    }

    desglosePersonasHTML = Object.values(porPersona).filter(p => p.totalUds > 0).map(p => `
      <div style="margin-top: 18px; page-break-inside: avoid;">
        <h4 style="margin: 0 0 8px; font-size: 13px; color: #0f766e; border-bottom: 1px solid #99f6e4; padding-bottom: 4px;">
          ${p.nombre} — ${p.totalUds} uds · ${formatMoney(p.totalVenta)}
        </h4>
        <table style="width:100%; border-collapse: collapse; font-size: 11px;">
          <thead>
            <tr style="background:#f0fdfa;">
              <th style="padding: 5px 6px; text-align:left; border:1px solid #ddd;">Producto</th>
              <th style="padding: 5px 6px; text-align:center; border:1px solid #ddd;">Cant.</th>
              <th style="padding: 5px 6px; text-align:right; border:1px solid #ddd;">P. Venta</th>
              <th style="padding: 5px 6px; text-align:right; border:1px solid #ddd;">Total</th>
            </tr>
          </thead>
          <tbody>
            ${p.items.map((it, i) => `
              <tr style="background:${i % 2 === 0 ? '#fff' : '#f8fafc'};">
                <td style="padding: 4px 6px; border:1px solid #ddd;">${it.nombre}</td>
                <td style="padding: 4px 6px; border:1px solid #ddd; text-align:center;">${it.cant}</td>
                <td style="padding: 4px 6px; border:1px solid #ddd; text-align:right;">${it.ventaUnit}</td>
                <td style="padding: 4px 6px; border:1px solid #ddd; text-align:right;">${formatMoney(it.total)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `).join('');
  }

  const tablaProductos = (tipo === 'completo' || tipo === 'detallado') ? `
    <h3 style="margin: 16px 0 8px; font-size: 14px;">Detalle por producto</h3>
    <table style="width:100%; border-collapse: collapse; font-size: 11px;">
      <thead>
        <tr style="background:#0f766e; color:white;">
          <th style="padding: 7px 6px; text-align:left; border:1px solid #0f766e;">Producto</th>
          <th style="padding: 7px 6px; text-align:center; border:1px solid #0f766e;">Vend.</th>
          <th style="padding: 7px 6px; text-align:right; border:1px solid #0f766e;">Costo</th>
          <th style="padding: 7px 6px; text-align:right; border:1px solid #0f766e;">Venta</th>
          <th style="padding: 7px 6px; text-align:right; border:1px solid #0f766e;">Inversión</th>
          <th style="padding: 7px 6px; text-align:right; border:1px solid #0f766e;">Total Venta</th>
        </tr>
      </thead>
      <tbody>
        ${r.detalle.map((d, i) => `
          <tr style="background:${i % 2 === 0 ? '#fff' : '#f8fafc'};">
            <td style="padding: 5px 6px; border:1px solid #ddd;">${d.nombre}</td>
            <td style="padding: 5px 6px; border:1px solid #ddd; text-align:center;">${d.vendido}</td>
            <td style="padding: 5px 6px; border:1px solid #ddd; text-align:right;">${d.costo}</td>
            <td style="padding: 5px 6px; border:1px solid #ddd; text-align:right;">${d.venta}</td>
            <td style="padding: 5px 6px; border:1px solid #ddd; text-align:right;">${formatMoney(d.inversion)}</td>
            <td style="padding: 5px 6px; border:1px solid #ddd; text-align:right;">${formatMoney(d.ventaTotal)}</td>
          </tr>
        `).join('') || '<tr><td colspan="6" style="padding:10px; text-align:center; color:#888;">Sin ventas</td></tr>'}
      </tbody>
      <tfoot>
        <tr style="background:#ecfdf5; font-weight:bold;">
          <td style="padding: 7px 6px; border:1px solid #ddd;" colspan="4">TOTALES</td>
          <td style="padding: 7px 6px; border:1px solid #ddd; text-align:right;">${formatMoney(r.inversion)}</td>
          <td style="padding: 7px 6px; border:1px solid #ddd; text-align:right;">${formatMoney(r.ventaTotal)}</td>
        </tr>
      </tfoot>
    </table>
  ` : '';

  const firmasHTML = firmas ? `
    <div style="margin-top: 36px; display: flex; justify-content: space-between; gap: 30px; font-size: 12px;">
      <div style="flex:1; text-align:center;">
        <div style="border-top: 1px solid #333; margin-top: 40px; padding-top: 6px;">Responsable / Entrega</div>
      </div>
      <div style="flex:1; text-align:center;">
        <div style="border-top: 1px solid #333; margin-top: 40px; padding-top: 6px;">Recibido / Caja</div>
      </div>
      ${turno.personas.length > 0 ? `
        <div style="flex:1; text-align:center;">
          <div style="border-top: 1px solid #333; margin-top: 40px; padding-top: 6px;">${turno.personas[0].nombre}</div>
        </div>
      ` : ''}
    </div>
  ` : '';

  const notasHTML = notas ? `
    <div style="margin-top: 24px;">
      <p style="margin: 0 0 6px; font-size: 12px; font-weight: bold;">Observaciones / Notas:</p>
      <div style="border: 1px solid #ccc; min-height: 60px; border-radius: 4px;"></div>
    </div>
  ` : '';

  const fechaHTML = fechaGen ? `
    <p style="margin: 0; font-size: 10px; color: #666;">Generado: ${new Date().toLocaleString('es-CU')}</p>
  ` : '';

  const html = `
    <div style="font-family: Arial, Helvetica, sans-serif; color: #111; font-size: 12px;">
      <div style="border-bottom: 2.5px solid #0f766e; padding-bottom: 10px; margin-bottom: 16px;">
        <div style="display:flex; justify-content:space-between; align-items:flex-start;">
          <div>
            <h1 style="margin:0; font-size: 20px; color: #0f766e; letter-spacing: 0.5px;">PARTE DE TURNO</h1>
            <p style="margin: 3px 0 0; font-size: 11px; color: #64748b;">Cafetería</p>
          </div>
          <div style="text-align:right; font-size: 11px; color: #444;">
            <p style="margin:0; font-weight:bold; font-size: 13px;">${turno.nombre}</p>
            <p style="margin: 3px 0 0;">Fecha: ${turno.fecha}</p>
            <p style="margin: 2px 0 0;">${turno.personas.map(p => p.nombre).join(' · ')}</p>
          </div>
        </div>
      </div>

      <table style="width:100%; border-collapse: collapse; margin-bottom: 14px; font-size: 12px;">
        <tr>
          <td style="padding: 10px; border: 1px solid #99f6e4; background:#f0fdfa; width:25%;">
            <div style="font-size:10px; color:#0f766e; text-transform:uppercase;">Venta Total</div>
            <div style="font-size:16px; font-weight:bold; margin-top:2px;">${formatMoney(r.ventaTotal)}</div>
          </td>
          <td style="padding: 10px; border: 1px solid #e2e8f0; background:#f8fafc; width:25%;">
            <div style="font-size:10px; color:#64748b; text-transform:uppercase;">Inversión</div>
            <div style="font-size:16px; font-weight:bold; margin-top:2px;">${formatMoney(r.inversion)}</div>
          </td>
          <td style="padding: 10px; border: 1px solid #bbf7d0; background:#f0fdf4; width:25%;">
            <div style="font-size:10px; color:#15803d; text-transform:uppercase;">Ganancia</div>
            <div style="font-size:16px; font-weight:bold; margin-top:2px; color:#15803d;">${formatMoney(r.gananciaBruta)}</div>
          </td>
          <td style="padding: 10px; border: 1px solid #e2e8f0; background:#f8fafc; width:25%;">
            <div style="font-size:10px; color:#64748b; text-transform:uppercase;">Unidades</div>
            <div style="font-size:16px; font-weight:bold; margin-top:2px;">${r.unidadesVendidas}</div>
          </td>
        </tr>
      </table>

      ${tablaProductos}
      ${desglosePersonasHTML}
      ${notasHTML}
      ${firmasHTML}

      <div style="margin-top: 20px; display:flex; justify-content:space-between; align-items:center; border-top: 1px solid #e2e8f0; padding-top: 8px;">
        ${fechaHTML}
        <p style="margin:0; font-size: 10px; color:#94a3b8;">Documento generado por Cafetería App</p>
      </div>
    </div>
  `;

  const printArea = document.getElementById('print-area');
  if (printArea) printArea.innerHTML = html;
}

let almacenFiltro = 'todos';

async function renderAlmacen() {
  const prods = (await getAll('productos')).filter(p => p.activo !== false).sort((a,b) => a.nombre.localeCompare(b.nombre));
  const bajo = prods.filter(p => (p.stock || 0) > 0 && (p.stock || 0) < 5);
  const cero = prods.filter(p => (p.stock || 0) === 0);
  const valorInventario = prods.reduce((s, p) => s + ((p.stock || 0) * (p.costo || 0)), 0);
  const totalUnidades = prods.reduce((s, p) => s + (p.stock || 0), 0);

  let lista = prods;
  if (almacenFiltro === 'bajo') lista = bajo;
  else if (almacenFiltro === 'cero') lista = cero;

  const main = $('#main');
  main.innerHTML = `
    <div class="p-4 space-y-4">
      <div class="grid grid-cols-3 gap-2">
        <div class="bg-brand-50 border border-brand-100 rounded-xl p-3 text-center">
          <p class="text-xs text-brand-700">Productos</p>
          <p class="text-xl font-bold text-brand-800">${prods.length}</p>
        </div>
        <div class="bg-amber-50 border border-amber-100 rounded-xl p-3 text-center">
          <p class="text-xs text-amber-700">Stock bajo</p>
          <p class="text-xl font-bold text-amber-800">${bajo.length}</p>
        </div>
        <div class="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
          <p class="text-xs text-slate-500">Unidades</p>
          <p class="text-xl font-bold text-slate-800">${totalUnidades}</p>
        </div>
      </div>

      ${esAdmin() ? `
        <div class="bg-white border border-slate-200 rounded-xl p-3 flex justify-between items-center">
          <span class="text-sm text-slate-600">Valor del inventario (costo)</span>
          <span class="font-bold text-brand-700">${formatMoney(valorInventario)}</span>
        </div>

        <div class="flex gap-2">
          <button onclick="descargarPlantillaCompras()" class="flex-1 bg-sky-600 text-white text-xs font-medium py-2.5 rounded-xl">
            ↓ Plantilla compras
          </button>
          <button onclick="document.getElementById('archivo-compras').click()" class="flex-1 bg-violet-600 text-white text-xs font-medium py-2.5 rounded-xl">
            ↑ Cargar compras
          </button>
          <input id="archivo-compras" type="file" accept=".csv,text/csv" class="hidden" onchange="importarComprasDesdeArchivo(this)">
        </div>
        <button onclick="verHistorialCompras()" class="w-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-sm font-semibold py-2.5 rounded-xl">📋 Historial de compras e inversión</button>
      ` : ''}

      <div class="flex gap-2">
        <button onclick="showMovimientoInventario('entrada')" class="flex-1 bg-emerald-600 text-white text-sm font-medium py-2.5 rounded-xl">
          + Entrada manual
        </button>
        <button onclick="showMovimientoInventario('salida')" class="flex-1 bg-red-500 text-white text-sm font-medium py-2.5 rounded-xl">
          − Salida
        </button>
        ${esAdmin() ? `
          <button onclick="showProductoModal()" class="bg-brand-600 text-white text-sm font-medium px-3 py-2.5 rounded-xl">
            + Prod
          </button>
        ` : ''}
      </div>

      <div class="flex gap-2">
        <input id="search-prod" type="search" placeholder="Buscar producto..." class="flex-1 border rounded-lg px-3 py-2 text-sm" oninput="filterAlmacen(this.value)">
      </div>
      <div class="flex gap-1.5 overflow-x-auto no-scrollbar">
        <button onclick="setAlmacenFiltro('todos')" class="shrink-0 text-xs px-3 py-1.5 rounded-full ${almacenFiltro==='todos' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'}">Todos (${prods.length})</button>
        <button onclick="setAlmacenFiltro('bajo')" class="shrink-0 text-xs px-3 py-1.5 rounded-full ${almacenFiltro==='bajo' ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-600'}">Stock bajo (${bajo.length})</button>
        <button onclick="setAlmacenFiltro('cero')" class="shrink-0 text-xs px-3 py-1.5 rounded-full ${almacenFiltro==='cero' ? 'bg-red-500 text-white' : 'bg-slate-100 text-slate-600'}">Sin stock (${cero.length})</button>
        <button onclick="verHistorialInventario()" class="shrink-0 text-xs px-3 py-1.5 rounded-full bg-slate-200 text-slate-800 font-medium">🕒 Auditoría Almacén</button>
      </div>

      <div id="lista-almacen" class="space-y-2">
        ${lista.map(p => {
          const stock = p.stock || 0;
          let badge = '';
          if (stock === 0) badge = '<span class="text-[10px] bg-red-100 text-red-700 px-1.5 py-0.5 rounded">Sin stock</span>';
          else if (stock < 5) badge = '<span class="text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded">Bajo</span>';
          return `
            <div class="bg-white border border-slate-200 rounded-xl p-3" data-nombre="${p.nombre.toLowerCase()}">
              <div class="flex justify-between items-start gap-2">
                <div class="flex-1 min-w-0" ${esAdmin() ? `onclick="showProductoModal('${p.id}')"` : ''}>
                  <p class="font-medium truncate">${p.nombre}</p>
                  <p class="text-xs text-slate-500 mt-0.5">${esAdmin() ? `Costo ${p.costo} · ` : ''}Venta ${p.venta}</p>
                  ${badge ? `<div class="mt-1">${badge}</div>` : ''}
                </div>
                <div class="text-right shrink-0">
                  <button onclick="showAjusteStock('${p.id}')" class="text-right">
                    <p class="text-xl font-bold ${stock === 0 ? 'text-red-600' : stock < 5 ? 'text-amber-600' : 'text-slate-800'}">${stock}</p>
                    <p class="text-[10px] text-slate-400">tocar para ajustar</p>
                  </button>
                </div>
              </div>
              <div class="mt-2 flex gap-2">
                <button onclick="showMovimientoInventario('entrada', '${p.id}')" class="flex-1 text-xs bg-emerald-50 text-emerald-700 py-1.5 rounded-lg font-medium">+ Entrada</button>
                <button onclick="showMovimientoInventario('salida', '${p.id}')" class="flex-1 text-xs bg-red-50 text-red-700 py-1.5 rounded-lg font-medium">− Salida</button>
                <button onclick="showAjusteStock('${p.id}')" class="flex-1 text-xs bg-slate-100 text-slate-600 py-1.5 rounded-lg font-medium">Ajustar</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
      ${lista.length === 0 ? '<p class="text-center text-slate-500 py-8">No hay productos en este filtro</p>' : ''}
    </div>
  `;
}

function setAlmacenFiltro(f) {
  almacenFiltro = f;
  renderAlmacen();
}

function filterAlmacen(q) {
  q = q.toLowerCase();
  $$('#lista-almacen > div').forEach(el => {
    el.style.display = el.dataset.nombre.includes(q) ? '' : 'none';
  });
}

function descargarPlantillaCompras() {
  const contenido = '\uFEFFProducto;Cantidad;Costo unitario;Fecha;Proveedor;Comprobante;Observaciones\r\n' +
    'Agua 400;24;200;' + todayStr() + ';Proveedor ejemplo;Factura 001;Compra de prueba\r\n';
  const blob = new Blob([contenido], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'plantilla-compras-cafeteria.csv';
  a.click();
  URL.revokeObjectURL(url);
  toast('Plantilla descargada');
}

function separarFilaCSV(linea, separador) {
  const campos = []; let actual = ''; let comillas = false;
  for (let i = 0; i < linea.length; i++) {
    const c = linea[i];
    if (c === '"' && linea[i + 1] === '"' && comillas) { actual += '"'; i++; }
    else if (c === '"') comillas = !comillas;
    else if (c === separador && !comillas) { campos.push(actual.trim()); actual = ''; }
    else actual += c;
  }
  campos.push(actual.trim());
  return campos;
}

function normalizarTexto(valor) {
  return String(valor || '').trim().toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

async function importarComprasDesdeArchivo(input) {
  const archivo = input.files && input.files[0];
  if (!archivo) return;
  try {
    const texto = (await archivo.text()).replace(/^\uFEFF/, '');
    const lineas = texto.split(/\r?\n/).filter(x => x.trim());
    if (lineas.length < 2) throw new Error('El archivo no contiene filas de compras.');
    const primera = lineas[0];
    const separador = (primera.match(/;/g) || []).length >= (primera.match(/,/g) || []).length ? ';' : ',';
    const encabezados = separarFilaCSV(primera, separador).map(normalizarTexto);
    const idx = nombre => encabezados.indexOf(normalizarTexto(nombre));
    const iProducto = idx('Producto'), iCantidad = idx('Cantidad'), iCosto = idx('Costo unitario');
    if (iProducto < 0 || iCantidad < 0 || iCosto < 0) {
      throw new Error('Faltan columnas obligatorias: Producto, Cantidad y Costo unitario.');
    }
    const iFecha = idx('Fecha'), iProveedor = idx('Proveedor'), iComp = idx('Comprobante'), iObs = idx('Observaciones');
    const productos = await getAll('productos');
    const mapa = new Map(productos.map(p => [normalizarTexto(p.nombre), p]));
    const compras = [];
    const errores = [];
    for (let n = 1; n < lineas.length; n++) {
      const c = separarFilaCSV(lineas[n], separador);
      if (!c.some(Boolean)) continue;
      const nombre = c[iProducto] || '';
      const cantidad = Number(String(c[iCantidad] || '').replace(',', '.'));
      const costo = Number(String(c[iCosto] || '').replace(',', '.'));
      const prod = mapa.get(normalizarTexto(nombre));
      if (!prod) { errores.push(`Fila ${n + 1}: producto "${nombre}" no existe.`); continue; }
      if (!Number.isFinite(cantidad) || cantidad <= 0) { errores.push(`Fila ${n + 1}: cantidad inválida.`); continue; }
      if (!Number.isFinite(costo) || costo < 0) { errores.push(`Fila ${n + 1}: costo unitario inválido.`); continue; }
      compras.push({ producto: prod, cantidad, costo, fecha: (iFecha >= 0 && c[iFecha]) || todayStr(), proveedor: iProveedor >= 0 ? c[iProveedor] : '', comprobante: iComp >= 0 ? c[iComp] : '', observaciones: iObs >= 0 ? c[iObs] : '' });
    }
    if (!compras.length) throw new Error(errores.length ? errores.join('\n') : 'No se encontraron compras válidas.');
    const detalleErrores = errores.length ? `\n\nSe omitirán ${errores.length} fila(s):\n${errores.slice(0, 8).join('\n')}` : '';
    const resumen = compras.map(x => `${x.producto.nombre}: +${x.cantidad} (costo ${x.costo})`).join('\n');
    if (!confirm(`Se agregarán al almacén ${compras.length} línea(s) de compra:\n\n${resumen}${detalleErrores}\n\n¿Confirmas la importación?`)) return;
    const compraId = `compra-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const totalCompra = compras.reduce((s, x) => s + x.cantidad * x.costo, 0);
    for (const compra of compras) {
      const p = await getById('productos', compra.producto.id);
      if (!p) continue;
      const stockAnterior = Number(p.stock) || 0;
      p.stock = stockAnterior + compra.cantidad;
      p.costo = compra.costo;
      await put('productos', p);
      const nota = [compra.proveedor && `Proveedor: ${compra.proveedor}`, compra.comprobante && `Comprobante: ${compra.comprobante}`, compra.observaciones].filter(Boolean).join(' | ');
      await add('movimientos', { tipo: 'entrada', productoId: p.id, productoNombre: p.nombre, cantidad: compra.cantidad, stockAnterior, stockNuevo: p.stock, motivo: 'Compra', nota, costoUnitario: compra.costo, subtotalCompra: compra.cantidad * compra.costo, totalCompra, compraId, proveedor: compra.proveedor, comprobante: compra.comprobante, fecha: compra.fecha, creado: new Date().toISOString() });
    }
    toast(`${compras.length} línea(s) de compra cargadas`);
    renderAlmacen();
  } catch (e) {
    alert(`No se pudo importar el archivo.\n${e.message}`);
  } finally {
    input.value = '';
  }
}

async function verHistorialCompras() {
  const movimientos = (await getAll('movimientos')).filter(m => m.motivo === 'Compra' || m.compraId);
  const grupos = new Map();
  movimientos.forEach((m, i) => {
    const key = m.compraId || `anterior-${m.id || i}`;
    if (!grupos.has(key)) grupos.set(key, { id: key, fecha: m.fecha || '', proveedor: m.proveedor || (m.nota || '').match(/Proveedor: ([^|]+)/)?.[1]?.trim() || '', comprobante: m.comprobante || (m.nota || '').match(/Comprobante: ([^|]+)/)?.[1]?.trim() || '', lineas: [], total: 0, creado: m.creado || '', usuario: m.usuarioRegistro || '' });
    const g = grupos.get(key);
    const subtotal = Number(m.subtotalCompra ?? ((Number(m.cantidad) || 0) * (Number(m.costoUnitario) || 0)));
    g.lineas.push({ producto: m.productoNombre || 'Producto', cantidad: Number(m.cantidad) || 0, costo: Number(m.costoUnitario) || 0, subtotal });
    g.total += subtotal;
    if ((m.creado || '') > g.creado) g.creado = m.creado || '';
    if (!g.fecha && m.fecha) g.fecha = m.fecha;
  });
  const compras = [...grupos.values()].sort((a, b) => (b.fecha + b.creado).localeCompare(a.fecha + a.creado));
  const inversion = compras.reduce((s, c) => s + c.total, 0);
  const overlay = document.createElement('div');
  overlay.id = 'modal-overlay';
  overlay.className = 'fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center';
  overlay.innerHTML = `
    <div class="bg-white w-full max-w-lg rounded-t-2xl sm:rounded-2xl max-h-[90vh] flex flex-col">
      <div class="p-4 border-b flex justify-between items-center sticky top-0 bg-white rounded-t-2xl">
        <div><h3 class="font-bold text-lg">Historial de compras</h3><p class="text-xs text-slate-500">Compras registradas en la nube</p></div>
        <button onclick="document.getElementById('modal-overlay').remove()" class="text-slate-400 text-2xl leading-none">&times;</button>
      </div>
      <div class="p-4 overflow-y-auto flex-1 space-y-3">
        <div class="bg-indigo-50 border border-indigo-100 rounded-xl p-4">
          <p class="text-xs text-indigo-700">Inversión acumulada registrada</p>
          <p class="text-2xl font-bold text-indigo-800">${formatMoney(inversion)}</p>
          <p class="text-xs text-indigo-600 mt-1">${compras.length} compra(s) · ${compras.reduce((s,c) => s + c.lineas.length, 0)} línea(s) de productos</p>
        </div>
        ${compras.length ? compras.map(c => `
          <div class="border border-slate-200 rounded-xl p-3 space-y-2">
            <div class="flex justify-between gap-2 items-start">
              <div>
                <p class="font-semibold text-sm">${c.fecha || 'Fecha no indicada'}</p>
                <p class="text-xs text-slate-500">${c.proveedor || 'Proveedor no indicado'}${c.comprobante ? ' · ' + c.comprobante : ''}</p>
                ${c.usuario ? `<p class="text-[10px] text-indigo-600">Cargado por: ${c.usuario}</p>` : ''}
              </div>
              <p class="font-bold text-indigo-700 whitespace-nowrap">${formatMoney(c.total)}</p>
            </div>
            <div class="border-t border-slate-100 pt-2 space-y-1">
              ${c.lineas.map(l => `<div class="flex justify-between gap-2 text-xs"><span class="text-slate-700">${l.producto} · ${l.cantidad} × ${formatMoney(l.costo)}</span><strong class="whitespace-nowrap">${formatMoney(l.subtotal)}</strong></div>`).join('')}
            </div>
          </div>`).join('') : '<p class="text-center text-slate-500 py-10">Todavía no hay compras importadas.</p>'}
      </div>
    </div>`;
  document.body.appendChild(overlay);
}

async function showMovimientoInventario(tipo, productoIdPre = null) {
  const productos = (await getAll('productos')).filter(p => p.activo !== false).sort((a,b) => a.nombre.localeCompare(b.nombre));
  const titulo = tipo === 'entrada' ? 'Entrada de mercancía' : 'Salida de inventario';
  const colorBtn = tipo === 'entrada' ? 'bg-emerald-600' : 'bg-red-500';

  const overlay = document.createElement('div');
  overlay.id = 'modal-overlay';
  overlay.className = 'fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center';
  overlay.innerHTML = `
    <div class="bg-white w-full max-w-lg rounded-t-2xl sm:rounded-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto">
      <div class="flex justify-between items-center">
        <h3 class="font-bold text-lg">${titulo}</h3>
        <button onclick="document.getElementById('modal-overlay').remove()" class="text-slate-400 text-2xl leading-none">&times;</button>
      </div>

      <div>
        <label class="text-sm font-medium">Producto *</label>
        <select id="inv-producto" class="w-full mt-1 border rounded-lg px-3 py-2.5">
          ${productos.map(p => `<option value="${p.id}" ${String(productoIdPre) === String(p.id) ? 'selected' : ''}>${p.nombre} (stock: ${p.stock || 0})</option>`).join('')}
        </select>
      </div>

      <div>
        <label class="text-sm font-medium">Cantidad *</label>
        <input id="inv-cantidad" type="number" min="1" value="1" class="w-full mt-1 border rounded-lg px-3 py-3 text-xl font-bold text-center">
      </div>

      <div>
        <label class="text-sm font-medium">Motivo</label>
        <select id="inv-motivo" class="w-full mt-1 border rounded-lg px-3 py-2.5">
          ${tipo === 'entrada' ? `
            <option value="Compra">Compra</option>
            <option value="Recepción">Recepción / Proveedor</option>
            <option value="Devolución">Devolución de turno</option>
            <option value="Otro">Otro</option>
          ` : `
            <option value="Merma">Merma / Dañado</option>
            <option value="Uso interno">Uso interno</option>
            <option value="Pérdida">Pérdida</option>
            <option value="Vencido">Vencido</option>
            <option value="Otro">Otro</option>
          `}
        </select>
      </div>

      <div>
        <label class="text-sm font-medium">Nota (opcional)</label>
        <input id="inv-nota" type="text" placeholder="Detalle adicional..." class="w-full mt-1 border rounded-lg px-3 py-2.5">
      </div>

      <button onclick="guardarMovimientoInventario('${tipo}')" class="w-full ${colorBtn} text-white font-semibold py-3.5 rounded-xl">
        Registrar ${tipo === 'entrada' ? 'entrada' : 'salida'}
      </button>
    </div>
  `;
  document.body.appendChild(overlay);
  setTimeout(() => $('#inv-cantidad')?.focus(), 100);
}

async function guardarMovimientoInventario(tipo) {
  const productoId = $('#inv-producto').value;
  const cantidad = Number($('#inv-cantidad').value);
  const motivo = $('#inv-motivo').value;
  const nota = $('#inv-nota').value.trim();

  if (!cantidad || cantidad < 1) return toast('Cantidad inválida', 'error');

  const p = await getById('productos', productoId);
  if (!p) return toast('Producto no encontrado', 'error');

  const stockAnterior = p.stock || 0;
  let stockNuevo;

  if (tipo === 'entrada') {
    stockNuevo = stockAnterior + cantidad;
  } else {
    if (cantidad > stockAnterior) {
      if (!confirm(`Solo hay ${stockAnterior} en stock. ¿Registrar salida de ${cantidad} de todas formas (quedará en 0)?`)) return;
      stockNuevo = 0;
    } else {
      stockNuevo = stockAnterior - cantidad;
    }
  }

  p.stock = stockNuevo;
  await put('productos', p);

  await add('movimientos', {
    tipo,
    productoId: p.id,
    productoNombre: p.nombre,
    cantidad,
    stockAnterior,
    stockNuevo,
    motivo,
    nota,
    fecha: todayStr(),
    creado: new Date().toISOString()
  });

  document.getElementById('modal-overlay')?.remove();
  toast(tipo === 'entrada' ? `+${cantidad} ${p.nombre}` : `−${cantidad} ${p.nombre}`);
  renderAlmacen();
}

async function showAjusteStock(productoId) {
  const p = await getById('productos', productoId);
  if (!p) return;

  const overlay = document.createElement('div');
  overlay.id = 'modal-overlay';
  overlay.className = 'fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center';
  overlay.innerHTML = `
    <div class="bg-white w-full max-w-lg rounded-t-2xl sm:rounded-2xl p-5 space-y-4">
      <h3 class="font-bold text-lg">Ajustar stock</h3>
      <p class="text-slate-600 font-medium">${p.nombre}</p>
      <p class="text-sm text-slate-500">Stock actual: <strong>${p.stock || 0}</strong></p>
      <div>
        <label class="text-sm font-medium">Nueva cantidad exacta</label>
        <input id="ajuste-cantidad" type="number" min="0" value="${p.stock || 0}" class="w-full mt-1 border rounded-lg px-3 py-3 text-xl font-bold text-center">
      </div>
      <div>
        <label class="text-sm font-medium">Motivo del ajuste</label>
        <select id="ajuste-motivo" class="w-full mt-1 border rounded-lg px-3 py-2.5">
          <option value="Conteo físico">Conteo físico</option>
          <option value="Corrección">Corrección de error</option>
          <option value="Inventario inicial">Inventario inicial</option>
          <option value="Otro">Otro</option>
        </select>
      </div>
      <div class="flex gap-2">
        <button onclick="document.getElementById('modal-overlay').remove()" class="flex-1 border py-3 rounded-xl">Cancelar</button>
        <button onclick="guardarAjusteStock('${p.id}')" class="flex-1 bg-brand-600 text-white font-semibold py-3 rounded-xl">Guardar</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  setTimeout(() => $('#ajuste-cantidad')?.focus(), 100);
}

async function guardarAjusteStock(id) {
  const cantidad = Number($('#ajuste-cantidad').value);
  const motivo = $('#ajuste-motivo')?.value || 'Ajuste';
  if (isNaN(cantidad) || cantidad < 0) return toast('Cantidad inválida', 'error');

  const p = await getById('productos', id);
  if (!p) return;

  const stockAnterior = p.stock || 0;
  p.stock = cantidad;
  await put('productos', p);

  await add('movimientos', {
    tipo: 'ajuste',
    productoId: p.id,
    productoNombre: p.nombre,
    cantidad: Math.abs(cantidad - stockAnterior),
    stockAnterior,
    stockNuevo: cantidad,
    motivo,
    nota: '',
    fecha: todayStr(),
    creado: new Date().toISOString()
  });

  document.getElementById('modal-overlay')?.remove();
  toast(`Stock de ${p.nombre}: ${cantidad}`);
  renderAlmacen();
}

async function verHistorialInventario() {
  const movs = (await getAll('movimientos')).sort((a, b) => (b.creado || '').localeCompare(a.creado || ''));

  const overlay = document.createElement('div');
  overlay.id = 'modal-overlay';
  overlay.className = 'fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center';
  overlay.innerHTML = `
    <div class="bg-white w-full max-w-lg rounded-t-2xl sm:rounded-2xl max-h-[85vh] flex flex-col">
      <div class="p-4 border-b flex justify-between items-center sticky top-0 bg-white">
        <div>
          <h3 class="font-bold text-lg">Auditoría de Almacén</h3>
          <p class="text-xs text-slate-500">Todos los cambios realizados por el equipo</p>
        </div>
        <button onclick="document.getElementById('modal-overlay').remove()" class="text-slate-400 text-2xl leading-none">&times;</button>
      </div>
      <div class="p-4 overflow-y-auto flex-1 space-y-2">
        ${movs.length === 0 ? '<p class="text-center text-slate-500 py-10">Sin movimientos todavía</p>' : ''}
        ${movs.slice(0, 80).map(m => {
          const color = m.tipo === 'entrada' ? 'text-emerald-600' : m.tipo === 'salida' ? 'text-red-600' : 'text-slate-600';
          const signo = m.tipo === 'entrada' ? '+' : m.tipo === 'salida' ? '−' : '→';
          return `
            <div class="bg-slate-50 border border-slate-100 rounded-xl p-3 text-sm">
              <div class="flex justify-between items-start">
                <div>
                  <p class="font-medium">${m.productoNombre}</p>
                  <p class="text-xs text-slate-500">${m.fecha} ${formatHora(m.creado)} · ${m.motivo || m.tipo}${m.nota ? ' · ' + m.nota : ''}</p>
                  <p class="text-[11px] text-brand-700 font-medium mt-0.5">👤 Por: ${m.usuarioRegistro || 'Sin registro'}</p>
                </div>
                <div class="text-right">
                  <p class="font-bold ${color}">${signo}${m.cantidad}</p>
                  <p class="text-[10px] text-slate-400">${m.stockAnterior} → ${m.stockNuevo}</p>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
}

async function renderDinero() {
  const movimientos = (await getAll('dinero')).sort((a,b) => (b.creado || b.fecha).localeCompare(a.creado || a.fecha));
  const total = movimientos.reduce((s, m) => s + (m.tipo === 'entrada' ? m.monto : -m.monto), 0);

  const main = $('#main');
  main.innerHTML = `
    <div class="p-4 space-y-4">
      <div class="bg-gradient-to-br from-emerald-600 to-emerald-800 text-white rounded-2xl p-5">
        <p class="text-emerald-100 text-sm">Saldo aproximado</p>
        <p class="text-3xl font-bold mt-1">${formatMoney(total)}</p>
      </div>

      <button onclick="showDineroModal()" class="w-full bg-brand-600 text-white font-semibold py-3 rounded-xl">
        + Registrar movimiento
      </button>

      <div class="space-y-2">
        ${movimientos.length === 0 ? '<p class="text-center text-slate-500 py-8">Sin movimientos aún</p>' : ''}
        ${movimientos.slice(0, 40).map(m => `
          <div class="bg-white border border-slate-200 rounded-xl p-3 flex justify-between items-center">
            <div>
              <p class="font-medium">${m.motivo || m.tipo}</p>
              <p class="text-xs text-slate-500">${m.fecha} ${formatHora(m.creado)} · ${m.medio || 'Efectivo'}</p>
              ${m.usuarioRegistro ? `<p class="text-[10px] text-slate-400">Por: ${m.usuarioRegistro}</p>` : ''}
            </div>
            <p class="font-bold ${m.tipo === 'entrada' ? 'text-emerald-600' : 'text-red-600'}">
              ${m.tipo === 'entrada' ? '+' : '-'}${formatMoney(m.monto)}
            </p>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function showDineroModal() {
  const overlay = document.createElement('div');
  overlay.id = 'modal-overlay';
  overlay.className = 'fixed inset-0 bg-black/50 z-50 flex items-end justify-center';
  overlay.innerHTML = `
    <div class="bg-white w-full max-w-lg rounded-t-2xl p-4 space-y-3">
      <h3 class="font-bold text-lg">Movimiento de dinero</h3>
      <div>
        <label class="text-sm">Tipo</label>
        <select id="din-tipo" class="w-full border rounded-lg px-3 py-2.5 mt-1">
          <option value="entrada">Entrada</option>
          <option value="salida">Salida</option>
        </select>
      </div>
      <div>
        <label class="text-sm">Monto (CUP)</label>
        <input id="din-monto" type="number" class="w-full border rounded-lg px-3 py-2.5 mt-1 text-lg">
      </div>
      <div>
        <label class="text-sm">Motivo</label>
        <input id="din-motivo" type="text" placeholder="Venta del día, compra, etc." class="w-full border rounded-lg px-3 py-2.5 mt-1">
      </div>
      <div>
        <label class="text-sm">Medio</label>
        <select id="din-medio" class="w-full border rounded-lg px-3 py-2.5 mt-1">
          <option>Efectivo</option>
          <option>Tarjeta BANDEC</option>
          <option>Tarjeta BPA</option>
          <option>Transferencia</option>
          <option>USD</option>
          <option>Otro</option>
        </select>
      </div>
      <button onclick="guardarDinero()" class="w-full bg-brand-600 text-white font-semibold py-3 rounded-xl">Guardar</button>
      <button onclick="document.getElementById('modal-overlay').remove()" class="w-full py-2 text-slate-500">Cancelar</button>
    </div>
  `;
  document.body.appendChild(overlay);
}

async function guardarDinero() {
  const tipo = $('#din-tipo').value;
  const monto = Number($('#din-monto').value);
  const motivo = $('#din-motivo').value.trim();
  const medio = $('#din-medio').value;
  if (!monto || monto <= 0) return toast('Monto inválido', 'error');

  await add('dinero', {
    tipo, monto, motivo, medio,
    fecha: todayStr(),
    creado: new Date().toISOString()
  });
  document.getElementById('modal-overlay')?.remove();
  toast('Movimiento guardado');
  renderDinero();
}

async function renderMas() {
  const main = $('#main');
  main.innerHTML = `
    <div class="p-4 space-y-2">
      <div class="bg-slate-100 rounded-xl p-3.5 mb-3 flex justify-between items-center">
        <div>
          <p class="text-xs text-slate-500">Sesión actual</p>
          <p class="font-bold text-slate-800">${currentUser.nombre} (${esAdmin() ? 'Administradora' : 'Trabajador'})</p>
        </div>
        <button onclick="cambiarUsuario()" class="text-xs bg-white border border-slate-300 px-3 py-1.5 rounded-lg font-medium">
          Cambiar usuario
        </button>
      </div>

      ${esAdmin() ? `
        <button onclick="navigate('productos')" class="w-full text-left bg-white border border-slate-200 rounded-xl p-4 flex justify-between items-center">
          <span class="font-medium">Productos y Precios</span>
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/></svg>
        </button>
        <button onclick="navigate('personas')" class="w-full text-left bg-white border border-slate-200 rounded-xl p-4 flex justify-between items-center">
          <span class="font-medium">Trabajadores / Personas</span>
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/></svg>
        </button>
        <button onclick="cambiarPinAdmin()" class="w-full text-left bg-white border border-slate-200 rounded-xl p-4 flex justify-between items-center">
          <span class="font-medium">Cambiar PIN de Administrador</span>
          <span class="text-xs text-slate-400">🔒</span>
        </button>
        <button onclick="exportarDatos()" class="w-full text-left bg-white border border-slate-200 rounded-xl p-4 flex justify-between items-center">
          <span class="font-medium">Exportar respaldo (JSON)</span>
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
        </button>
        <button onclick="if(confirm('¿Borrar TODOS los datos de la nube? Esta acción no se puede deshacer.')) limpiarDB()" class="w-full text-left bg-red-50 border border-red-200 text-red-700 rounded-xl p-4">
          Borrar todos los datos
        </button>
      ` : `
        <div class="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-800">
          Estás en modo <strong>Trabajador</strong>. La gestión de precios, catálogo y eliminación de datos está restringida al Administrador.
        </div>
      `}

      <div class="pt-4 text-center text-xs text-slate-400">
        Versión Nube v2.0 · Sincronización en tiempo real<br>
        Conectado a Firebase Firestore
      </div>
    </div>
  `;
}

async function cambiarPinAdmin() {
  const nuevo = prompt('Escribe el nuevo PIN numérico para Administrador (mínimo 4 dígitos):');
  if (!nuevo || nuevo.trim().length < 4) return toast('PIN demasiado corto', 'error');
  await setConfig('admin_pin', nuevo.trim());
  toast('PIN actualizado correctamente');
}

async function renderProductos() {
  if (!esAdmin()) return navigate('home');
  const prods = (await getAll('productos')).sort((a,b) => a.nombre.localeCompare(b.nombre));
  const main = $('#main');
  main.innerHTML = `
    <div class="p-4 space-y-3">
      <button onclick="showProductoModal()" class="w-full bg-brand-600 text-white font-semibold py-3 rounded-xl">
        + Agregar producto
      </button>
      <p class="text-xs text-slate-500">Toca un producto para editarlo.</p>
      ${prods.map(p => `
        <div class="bg-white border border-slate-200 rounded-xl p-3 flex justify-between items-center">
          <div class="flex-1 min-w-0" onclick="showProductoModal('${p.id}')">
            <p class="font-medium">${p.nombre}</p>
            <p class="text-xs text-slate-500">Costo ${p.costo} · Venta ${p.venta} · Stock ${p.stock || 0}</p>
          </div>
          <button onclick="eliminarProducto('${p.id}')" class="text-red-500 text-sm ml-2 px-2 py-1">✕</button>
        </div>
      `).join('')}
      ${prods.length === 0 ? '<p class="text-center text-slate-500 py-8">No hay productos todavía</p>' : ''}
    </div>
  `;
}

async function showProductoModal(productoId = null) {
  if (!esAdmin()) return toast('Solo el administrador puede editar productos', 'error');
  let p = { nombre: '', costo: '', venta: '', stock: 0 };
  if (productoId) {
    p = await getById('productos', productoId) || p;
  }

  const overlay = document.createElement('div');
  overlay.id = 'modal-overlay';
  overlay.className = 'fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center';
  overlay.innerHTML = `
    <div class="bg-white w-full max-w-lg rounded-t-2xl sm:rounded-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto">
      <div class="flex justify-between items-center">
        <h3 class="font-bold text-lg">${productoId ? 'Editar producto' : 'Nuevo producto'}</h3>
        <button onclick="document.getElementById('modal-overlay').remove()" class="text-slate-400 text-2xl leading-none">&times;</button>
      </div>

      <div>
        <label class="text-sm font-medium text-slate-700">Nombre del producto *</label>
        <input id="prod-nombre" type="text" value="${p.nombre || ''}" placeholder="Ej: Galletas María, Refresco, etc."
          class="w-full mt-1 border border-slate-300 rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-brand-500 outline-none">
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="text-sm font-medium text-slate-700">Precio costo *</label>
          <input id="prod-costo" type="number" min="0" value="${p.costo ?? ''}" placeholder="0"
            class="w-full mt-1 border border-slate-300 rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-brand-500 outline-none">
        </div>
        <div>
          <label class="text-sm font-medium text-slate-700">Precio venta *</label>
          <input id="prod-venta" type="number" min="0" value="${p.venta ?? ''}" placeholder="0"
            class="w-full mt-1 border border-slate-300 rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-brand-500 outline-none">
        </div>
      </div>

      <div>
        <label class="text-sm font-medium text-slate-700">Stock inicial / actual</label>
        <input id="prod-stock" type="number" min="0" value="${p.stock ?? 0}"
          class="w-full mt-1 border border-slate-300 rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-brand-500 outline-none">
      </div>

      <button onclick="guardarProducto(${productoId ? `'${productoId}'` : 'null'})" class="w-full bg-brand-600 hover:bg-brand-700 text-white font-semibold py-3.5 rounded-xl">
        ${productoId ? 'Guardar cambios' : 'Agregar producto'}
      </button>
    </div>
  `;
  document.body.appendChild(overlay);
  setTimeout(() => $('#prod-nombre')?.focus(), 100);
}

async function guardarProducto(productoId) {
  const nombre = $('#prod-nombre').value.trim();
  const costo = Number($('#prod-costo').value);
  const venta = Number($('#prod-venta').value);
  const stock = Number($('#prod-stock').value) || 0;

  if (!nombre) return toast('Escribe el nombre del producto', 'error');
  if (isNaN(costo) || costo < 0) return toast('Precio de costo inválido', 'error');
  if (isNaN(venta) || venta < 0) return toast('Precio de venta inválido', 'error');

  if (productoId && productoId !== 'null') {
    const p = await getById('productos', productoId);
    if (!p) return toast('Producto no encontrado', 'error');
    p.nombre = nombre;
    p.costo = costo;
    p.venta = venta;
    p.stock = stock;
    await put('productos', p);
    toast('Producto actualizado');
  } else {
    await add('productos', { nombre, costo, venta, stock, activo: true });
    toast('Producto agregado');
  }

  document.getElementById('modal-overlay')?.remove();

  if (currentScreen === 'productos') renderProductos();
  else if (currentScreen === 'almacen') renderAlmacen();
  else navigate('productos');
}

async function eliminarProducto(id) {
  if (!esAdmin()) return;
  if (!confirm('¿Eliminar este producto?')) return;
  await remove('productos', id);
  toast('Producto eliminado');
  renderProductos();
}

async function renderPersonas() {
  if (!esAdmin()) return navigate('home');
  const pers = await getAll('personas');
  const main = $('#main');
  main.innerHTML = `
    <div class="p-4 space-y-3">
      <button onclick="showAddPersona()" class="w-full bg-brand-600 text-white font-semibold py-3 rounded-xl">+ Agregar persona</button>
      ${pers.map(p => `
        <div class="bg-white border rounded-xl p-3 flex justify-between items-center">
          <span class="font-medium" style="color:${p.color}">${p.nombre}</span>
          <button onclick="eliminarPersona('${p.id}')" class="text-red-500 text-sm">Eliminar</button>
        </div>
      `).join('')}
    </div>
  `;
}

function showAddPersona() {
  const nombre = prompt('Nombre de la persona:');
  if (!nombre) return;
  const color = '#' + Math.floor(Math.random()*16777215).toString(16).padStart(6, '0');
  add('personas', { nombre: nombre.trim(), color }).then(() => {
    toast('Persona agregada');
    renderPersonas();
  });
}

async function eliminarPersona(id) {
  if (!confirm('¿Eliminar?')) return;
  await remove('personas', id);
  renderPersonas();
}

async function exportarDatos() {
  const data = {
    productos: await getAll('productos'),
    personas: await getAll('personas'),
    turnos: await getAll('turnos'),
    movimientos: await getAll('movimientos'),
    dinero: await getAll('dinero'),
    exportado: new Date().toISOString()
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `cafeteria-nube-backup-${todayStr()}.json`;
  a.click();
  toast('Datos exportados');
}

async function limpiarDB() {
  if (!esAdmin()) return;
  const stores = ['productos', 'personas', 'turnos', 'dinero', 'movimientos'];
  for (const s of stores) {
    const snap = await db.collection(s).get();
    const batch = db.batch();
    snap.docs.forEach(doc => batch.delete(doc.ref));
    await batch.commit();
  }
  await seedIfEmpty();
  toast('Base de datos reiniciada');
  navigate('home');
}

// ========== INIT ==========
document.addEventListener('DOMContentLoaded', async () => {
  iniciarListenersTiempoReal();
  await seedIfEmpty();
  actualizarBadgeUsuario();

  function updateOnlineStatus() {
    const el = $('#sync-status');
    if (navigator.onLine) {
      el.textContent = 'En línea';
      el.className = 'text-xs bg-emerald-600 px-2 py-1 rounded-full';
    } else {
      el.textContent = 'Offline';
      el.className = 'text-xs bg-amber-600 px-2 py-1 rounded-full';
    }
  }
  window.addEventListener('online', updateOnlineStatus);
  window.addEventListener('offline', updateOnlineStatus);
  updateOnlineStatus();

  $$('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => navigate(btn.dataset.screen));
  });

  $('#btn-menu')?.addEventListener('click', () => navigate('mas'));

  if (currentUser) {
    navigate('home');
  } else {
    mostrarPantallaLogin();
  }
});