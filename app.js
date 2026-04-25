// ============================================================
//  UTILIDADES DE NAVEGACIÓN
// ============================================================
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

function showSection(id) {
  document.querySelectorAll('.section').forEach(s => s.classList.add('hidden'));
  const sec = document.getElementById(id);
  sec.classList.remove('hidden');
  if (id === 'sec-history') renderHistory();
}

// ============================================================
//  MANEJO DE DATOS (localStorage)
// ============================================================
function getUsers() {
  return JSON.parse(localStorage.getItem('banco_users') || '{}');
}
function saveUsers(users) {
  localStorage.setItem('banco_users', JSON.stringify(users));
}
function getSession() {
  return localStorage.getItem('banco_session');
}
function setSession(username) {
  localStorage.setItem('banco_session', username);
}
function clearSession() {
  localStorage.removeItem('banco_session');
}

// ============================================================
//  REGISTRO
// ============================================================
function register() {
  const name    = document.getElementById('reg-name').value.trim();
  const user    = document.getElementById('reg-user').value.trim().toLowerCase();
  const pass    = document.getElementById('reg-pass').value;
  const balance = parseFloat(document.getElementById('reg-balance').value) || 0;
  const errEl   = document.getElementById('reg-error');

  if (!name || !user || !pass) { errEl.textContent = 'Completa todos los campos.'; return; }
  if (user.includes(' ')) { errEl.textContent = 'El usuario no puede tener espacios.'; return; }

  const users = getUsers();
  if (users[user]) { errEl.textContent = 'Ese usuario ya existe.'; return; }

  users[user] = { name, pass, balance, history: [] };
  saveUsers(users);
  errEl.style.color = '#22c55e';
  errEl.textContent = '¡Cuenta creada! Redirigiendo...';
  setTimeout(() => {
    errEl.textContent = '';
    errEl.style.color = '#f87171';
    showScreen('screen-login');
  }, 1500);
}

// ============================================================
//  LOGIN
// ============================================================
function login() {
  const user = document.getElementById('login-user').value.trim().toLowerCase();
  const pass = document.getElementById('login-pass').value;
  const errEl = document.getElementById('login-error');

  const users = getUsers();
  if (!users[user] || users[user].pass !== pass) {
    errEl.textContent = 'Usuario o contraseña incorrectos.';
    return;
  }

  setSession(user);
  loadDashboard(user);
  showScreen('screen-dashboard');
}

function logout() {
  clearSession();
  document.getElementById('login-user').value = '';
  document.getElementById('login-pass').value = '';
  showScreen('screen-login');
}

// ============================================================
//  DASHBOARD
// ============================================================
function loadDashboard(username) {
  const users = getUsers();
  const user  = users[username];
  document.getElementById('nav-username').textContent = user.name;
  document.getElementById('balance-user').textContent = '@' + username;
  updateBalance(user.balance);
  // Ocultar secciones al cargar
  document.querySelectorAll('.section').forEach(s => s.classList.add('hidden'));
}

function updateBalance(amount) {
  document.getElementById('balance-amount').textContent =
    '$' + amount.toLocaleString('es-CO', { minimumFractionDigits: 2 });
}

// ============================================================
//  OPERACIONES
// ============================================================
function deposit() {
  const amount = parseFloat(document.getElementById('dep-amount').value);
  const msgEl  = document.getElementById('dep-msg');
  if (!amount || amount <= 0) { msgEl.style.color='#f87171'; msgEl.textContent = 'Ingresa un monto válido.'; return; }

  const username = getSession();
  const users    = getUsers();
  users[username].balance += amount;
  addHistory(users[username], 'Depósito', amount, 'income');
  saveUsers(users);
  updateBalance(users[username].balance);
  msgEl.style.color = '#22c55e';
  msgEl.textContent = `✅ Depósito de $${amount.toLocaleString()} exitoso.`;
  document.getElementById('dep-amount').value = '';
}

function withdraw() {
  const amount = parseFloat(document.getElementById('with-amount').value);
  const msgEl  = document.getElementById('with-msg');
  if (!amount || amount <= 0) { msgEl.style.color='#f87171'; msgEl.textContent = 'Ingresa un monto válido.'; return; }

  const username = getSession();
  const users    = getUsers();
  if (amount > users[username].balance) {
    msgEl.style.color = '#f87171';
    msgEl.textContent = '❌ Saldo insuficiente.';
    return;
  }

  users[username].balance -= amount;
  addHistory(users[username], 'Retiro', amount, 'expense');
  saveUsers(users);
  updateBalance(users[username].balance);
  msgEl.style.color = '#22c55e';
  msgEl.textContent = `✅ Retiro de $${amount.toLocaleString()} exitoso.`;
  document.getElementById('with-amount').value = '';
}

function transfer() {
  const targetUser = document.getElementById('trans-user').value.trim().toLowerCase();
  const amount     = parseFloat(document.getElementById('trans-amount').value);
  const msgEl      = document.getElementById('trans-msg');

  const username = getSession();
  const users    = getUsers();

  if (!targetUser || !amount || amount <= 0) { msgEl.style.color='#f87171'; msgEl.textContent = 'Completa todos los campos.'; return; }
  if (targetUser === username)               { msgEl.style.color='#f87171'; msgEl.textContent = 'No puedes transferirte a ti mismo.'; return; }
  if (!users[targetUser])                    { msgEl.style.color='#f87171'; msgEl.textContent = 'Usuario destino no existe.'; return; }
  if (amount > users[username].balance)      { msgEl.style.color='#f87171'; msgEl.textContent = '❌ Saldo insuficiente.'; return; }

  users[username].balance  -= amount;
  users[targetUser].balance += amount;
  addHistory(users[username],   `Transferencia a @${targetUser}`,   amount, 'expense');
  addHistory(users[targetUser], `Transferencia de @${username}`,    amount, 'income');
  saveUsers(users);
  updateBalance(users[username].balance);
  msgEl.style.color = '#22c55e';
  msgEl.textContent = `✅ Transferencia de $${amount.toLocaleString()} a @${targetUser} exitosa.`;
  document.getElementById('trans-user').value   = '';
  document.getElementById('trans-amount').value = '';
}

// ============================================================
//  HISTORIAL
// ============================================================
function addHistory(userObj, description, amount, type) {
  const now = new Date();
  userObj.history.unshift({
    description,
    amount,
    type,
    date: now.toLocaleString('es-CO')
  });
}

function renderHistory() {
  const username = getSession();
  const users    = getUsers();
  const history  = users[username].history;
  const container = document.getElementById('history-list');

  if (history.length === 0) {
    container.innerHTML = '<p style="color:#64748b;text-align:center">Sin movimientos aún.</p>';
    return;
  }

  container.innerHTML = history.map(h => `
    <div class="hist-item ${h.type}">
      <div>
        <div class="hist-desc">${h.description}</div>
        <div class="hist-date">${h.date}</div>
      </div>
      <div class="hist-amount">
        ${h.type === 'income' ? '+' : '-'}$${h.amount.toLocaleString()}
      </div>
    </div>
  `).join('');
}

// ============================================================
//  INICIO: revisar si ya hay sesión activa
// ============================================================
(function init() {
  const session = getSession();
  if (session && getUsers()[session]) {
    loadDashboard(session);
    showScreen('screen-dashboard');
  } else {
    showScreen('screen-login');
  }
})();