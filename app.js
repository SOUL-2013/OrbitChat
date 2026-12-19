const $ = (id) => document.getElementById(id);
const channels = [
  { id: 'general', description: 'Everyday conversations' },
  { id: 'projects', description: 'Share ideas and project updates' },
  { id: 'off-topic', description: 'Everything else' }
];
let current = channels[0].id;
let name = localStorage.getItem('orbit-name') || 'Guest';
let messages = [];
let backend;
let unsubscribe = () => {};
const localKey = 'orbit-chat-messages-v1';
const readLocal = () => {
  try { return JSON.parse(localStorage.getItem(localKey) || '[]'); }
  catch { return []; }
};
const initial = () => {
  messages = readLocal();
  backend = {
    listen: (room, callback) => {
      const listener = () => callback(readLocal().filter(m => m.room === room));
      const onStorage = (e) => { if (e.key === localKey) listener(); };
      window.addEventListener('storage', onStorage);
      listener();
      return () => window.removeEventListener('storage', onStorage);
    },
    send: async (message) => {
      const all = [...readLocal(), message].slice(-500);
      localStorage.setItem(localKey, JSON.stringify(all));
      messages = all.filter(m => m.room === current);
      renderMessages();
    }
  };
  $('status').textContent = 'Local preview';
};
function initials(value) { return [...value.trim()][0]?.toUpperCase() || '?'; }
function profile() {
  $('myName').textContent = name;
  $('myAvatar').textContent = initials(name);
}
function renderMessages() {
  const box = $('messages');
  box.replaceChildren();
  if (!messages.length) {
    const welcome = document.createElement('div');
    welcome.className = 'welcome';
    welcome.innerHTML = '<div class="mark">◉</div><h2>Welcome to #' + current + '</h2><p>Start the conversation with a message below.</p>';
    box.append(welcome);
    return;
  }
  for (const m of messages) {
    const row = document.createElement('article');
    row.className = 'message-row';
    const avatar = document.createElement('span');
    avatar.className = 'avatar';
    avatar.textContent = initials(String(m.name || 'Guest'));
    const body = document.createElement('div');
    body.className = 'message-body';
    const meta = document.createElement('div');
    meta.className = 'message-meta';
    const author = document.createElement('strong');
    author.textContent = String(m.name || 'Guest');
    const time = document.createElement('time');
    const date = new Date(m.createdAt);
    time.textContent = Number.isNaN(date.getTime()) ? '' : date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    bubble.textContent = String(m.text || '');
    meta.append(author, time);
    body.append(meta, bubble);
    row.append(avatar, body);
    box.append(row);
  }
  box.scrollTop = box.scrollHeight;
}
function selectChannel(id) {
  const channel = channels.find(c => c.id === id);
  if (!channel) return;
  current = id;
  $('channelName').textContent = id;
  $('channelDescription').textContent = channel.description;
  $('channels').replaceChildren();
  for (const c of channels) {
    const button = document.createElement('button');
    button.className = 'channel' + (c.id === id ? ' active' : '');
    button.type = 'button';
    button.setAttribute('aria-current', c.id === id ? 'page' : 'false');
    const symbol = document.createElement('span');
    symbol.textContent = '#';
    button.append(symbol, document.createTextNode(c.id));
    button.addEventListener('click', () => { selectChannel(c.id); $('sidebar').classList.remove('open'); });
    $('channels').append(button);
  }
  unsubscribe();
  messages = [];
  renderMessages();
  unsubscribe = backend.listen(id, (items) => { if (current === id) { messages = items; renderMessages(); } });
}
$('composer').addEventListener('submit', async (event) => {
  event.preventDefault();
  const text = $('message').value.trim();
  if (!text) return;
  const message = { room: current, name, text, createdAt: Date.now() };
  $('message').value = '';
  try { await backend.send(message); }
  catch { $('message').value = text; $('status').textContent = 'Message failed'; }
  $('message').focus();
});
$('message').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('composer').requestSubmit(); }
});
$('profileButton').addEventListener('click', () => { $('nameInput').value = name; $('profileDialog').showModal(); });
$('cancelProfile').addEventListener('click', () => $('profileDialog').close());
$('profileForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const next = $('nameInput').value.trim();
  if (!next) return;
  name = next;
  localStorage.setItem('orbit-name', name);
  profile();
  $('profileDialog').close();
});
$('menuButton').addEventListener('click', () => $('sidebar').classList.toggle('open'));
async function start() {
  initial();
  profile();
  selectChannel(current);
  try {
    const { firebaseConfig } = await import('./firebase-config.js');
    if (!firebaseConfig?.projectId) return;
    const appSdk = await import('https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js');
    const fs = await import('https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js');
    const db = fs.getFirestore(appSdk.initializeApp(firebaseConfig));
    unsubscribe();
    backend = {
      listen: (room, callback) => fs.onSnapshot(
        fs.query(fs.collection(db, 'messages'), fs.where('room', '==', room), fs.limit(200)),
        snap => callback(snap.docs.map(d => d.data()).sort((a, b) => a.createdAt - b.createdAt)),
        () => { $('status').textContent = 'Connection failed'; }
      ),
      send: (message) => fs.addDoc(fs.collection(db, 'messages'), message)
    };
    $('status').textContent = 'Firebase connected';
    selectChannel(current);
  } catch {
    // No local Firebase configuration is needed for the local preview.
  }
}
start();
