import { SongNode, resetMemoryCounter } from './src/ds/SongNode.js';
import { SinglyLinkedList } from './src/ds/SinglyLinkedList.js';
import { DoublyLinkedList } from './src/ds/DoublyLinkedList.js';
import { CircularLinkedList } from './src/ds/CircularLinkedList.js';
import {
  detectCycleWithSteps,
  generateShuffledOrder,
  comparePlaybackModes,
} from './src/ds/algorithms.js';

const DEFAULT_SONGS = [
  { id: 'S-101', name: 'Blinding Lights', artist: 'The Weeknd', duration: 200, color: '#ef4444' },
  { id: 'S-102', name: 'Levitating', artist: 'Dua Lipa', duration: 203, color: '#a855f7' },
  { id: 'S-103', name: 'Starboy', artist: 'The Weeknd', duration: 230, color: '#38bdf8' },
  { id: 'S-104', name: 'As It Was', artist: 'Harry Styles', duration: 167, color: '#f59e0b' },
  { id: 'S-105', name: 'Midnight City', artist: 'M83', duration: 243, color: '#1db954' },
];

const state = {
  mode: 'doubly', // 'singly' | 'doubly' | 'circular'
  list: null,
  isPlaying: false,
  elapsed: 0,
  timerId: null,
  shuffleEnabled: false,
  repeatOne: false,
  shuffledOrder: [],
  shuffleCursor: 0,
  cycleResult: null,
  cycleStepIdx: -1,
  lastTransition: null,
  pulseTimerId: null,
};

// DOM Elements
const modeButtons = document.querySelectorAll('.mode-btn');
const activeModeBadge = document.getElementById('activeModeBadge');
const playlistStats = document.getElementById('playlistStats');
const nodeChain = document.getElementById('nodeChain');
const trackTableBody = document.getElementById('trackTableBody');
const searchInput = document.getElementById('searchInput');
const opLog = document.getElementById('opLog');

const npArt = document.getElementById('npArt');
const npTitle = document.getElementById('npTitle');
const npArtist = document.getElementById('npArtist');
const npAddr = document.getElementById('npAddr');
const playPauseBtn = document.getElementById('playPauseBtn');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const shuffleToggleBtn = document.getElementById('shuffleToggleBtn');
const repeatToggleBtn = document.getElementById('repeatToggleBtn');
const elapsedTime = document.getElementById('elapsedTime');
const totalTime = document.getElementById('totalTime');
const progressFill = document.getElementById('progressFill');
const playbackModeBadge = document.getElementById('playbackModeBadge');

const sidebarNowPlaying = document.getElementById('sidebarNowPlaying');
const sidebarDisc = document.getElementById('sidebarDisc');
const sidebarDiscLabel = document.getElementById('sidebarDiscLabel');
const sidebarEqBars = document.getElementById('sidebarEqBars');
const sidebarSongTitle = document.getElementById('sidebarSongTitle');
const sidebarSongArtist = document.getElementById('sidebarSongArtist');
const sidebarSongId = document.getElementById('sidebarSongId');
const sidebarSongAddr = document.getElementById('sidebarSongAddr');

const audioPlayer = new Audio();
audioPlayer.volume = 0.8;
const audioSourceCache = new Map(); // songId -> { audioUrl, artworkUrl }
let activeAudioSongId = null;
let isSeeking = false;

async function resolveAudioForNode(node) {
  if (!node) return null;
  if (audioSourceCache.has(node.id)) {
    return audioSourceCache.get(node.id);
  }
  const term = `${node.name} ${node.artist}`;
  const isLocal =
    window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

  try {
    let data = null;
    if (isLocal) {
      const res = await fetch(`/api/preview?term=${encodeURIComponent(term)}`);
      if (res.ok) data = await res.json();
    }

    if (!data || !data.found) {
      const itunesRes = await fetch(
        `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=song&limit=1`
      );
      if (itunesRes.ok) {
        const json = await itunesRes.json();
        const track = json.results && json.results[0];
        if (track && track.previewUrl) {
          data = {
            found: true,
            previewUrl: track.previewUrl,
            artworkUrl: track.artworkUrl100 || null,
          };
        }
      }
    }

    if (data && data.found && data.previewUrl) {
      const info = { audioUrl: data.previewUrl, artworkUrl: data.artworkUrl || null };
      audioSourceCache.set(node.id, info);
      if (node.duration === 200) {
        node.duration = 30;
      }
      return info;
    }
  } catch {
    // Offline or network error
  }
  return null;
}

function preloadAllPlaylistAudio() {
  state.list.toArray().forEach((node) => {
    resolveAudioForNode(node).then(() => {
      if (state.list.current === node) {
        renderPlayerBar();
        renderSidebarPlayer(false);
      }
    });
  });
}

function resetAudioToStart() {
  audioPlayer.pause();
  audioPlayer.currentTime = 0;
  state.elapsed = 0;
  activeAudioSongId = null;
}

async function playCurrentNodeAudio(forceRestart = false) {
  const curr = state.list.current;
  if (!curr) return;

  const isNewSong = forceRestart || activeAudioSongId !== curr.id;
  if (isNewSong) {
    state.elapsed = 0;
  }

  let info = audioSourceCache.get(curr.id);
  if (!info) {
    info = await resolveAudioForNode(curr);
    if (state.list.current !== curr || !state.isPlaying) return;
  }

  if (info && info.audioUrl) {
    if (isNewSong || audioPlayer.src !== info.audioUrl) {
      audioPlayer.src = info.audioUrl;
      audioPlayer.currentTime = 0;
      state.elapsed = 0;
      activeAudioSongId = curr.id;
    }
    try {
      await audioPlayer.play();
      logOp(`🔊 Playing: ${curr.name} (${curr.artist})`);
    } catch {
      state.isPlaying = false;
      logOp('Click ▶ Play to start audio');
    }
  } else {
    audioPlayer.pause();
    audioPlayer.removeAttribute('src');
    activeAudioSongId = null;
    state.isPlaying = false;
    logOp(`No audio source for "${curr.name}" — upload an MP3 file in the sidebar`);
  }
  renderPlayerBar();
  renderSidebarPlayer(false);
}

function triggerWavePulse(fromId, toId, direction) {
  if (state.pulseTimerId) clearTimeout(state.pulseTimerId);
  state.lastTransition = { fromId, toId, direction };
  state.pulseTimerId = setTimeout(() => {
    state.lastTransition = null;
    document
      .querySelectorAll('.chain-arrow.pulse-forward, .chain-arrow.pulse-backward, .circular-loop-badge.pulse-forward, .circular-loop-badge.pulse-backward, .node-card.pulse-arrive')
      .forEach((el) => el.classList.remove('pulse-forward', 'pulse-backward', 'pulse-arrive'));
  }, 780);
}

function renderSidebarPlayer(animatePop = false) {
  const curr = state.list.current;
  if (!curr) {
    sidebarSongTitle.textContent = 'Select a Song';
    sidebarSongArtist.textContent = 'Click any node or track';
    sidebarSongId.textContent = '—';
    sidebarSongAddr.textContent = 'NULL';
    sidebarDiscLabel.style.background = '#334155';
    sidebarDiscLabel.textContent = '♪';
    sidebarDisc.classList.add('is-paused');
    sidebarEqBars.classList.add('is-paused');
    return;
  }

  sidebarSongTitle.textContent = curr.name;
  sidebarSongArtist.textContent = curr.artist;
  sidebarSongId.textContent = curr.id;
  sidebarSongAddr.textContent = curr.memoryAddr;
  const info = audioSourceCache.get(curr.id);
  if (info && info.artworkUrl) {
    sidebarDiscLabel.style.background = `url(${info.artworkUrl}) center/cover no-repeat`;
    sidebarDiscLabel.textContent = '';
  } else {
    sidebarDiscLabel.style.background = curr.color;
    sidebarDiscLabel.textContent = curr.name.charAt(0).toUpperCase();
  }

  const paused = !state.isPlaying;
  sidebarDisc.classList.toggle('is-paused', paused);
  sidebarEqBars.classList.toggle('is-paused', paused);

  if (animatePop) {
    sidebarNowPlaying.classList.remove('disc-open');
    void sidebarNowPlaying.offsetWidth; // reflow to restart pop animation
    sidebarNowPlaying.classList.add('disc-open');
  }
}

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function logOp(message) {
  const li = document.createElement('li');
  li.textContent = message;
  opLog.prepend(li);
  if (opLog.children.length > 40) {
    opLog.removeChild(opLog.lastChild);
  }
}

function createListForMode(mode, songsData, currentId = null) {
  let list;
  if (mode === 'singly') list = new SinglyLinkedList();
  else if (mode === 'circular') list = new CircularLinkedList();
  else list = new DoublyLinkedList();

  songsData.forEach((s) => list.append(s));
  if (currentId) {
    list.playById(currentId);
  }
  return list;
}

function suggestNextSongId() {
  let num = 101 + state.list.length;
  while (state.list.hasId(`S-${num}`)) num++;
  const input = document.getElementById('songIdInput');
  if (input) input.value = `S-${num}`;
}

function initDemo() {
  resetAudioToStart();
  audioPlayer.removeAttribute('src');
  resetMemoryCounter();
  state.mode = 'doubly';
  state.list = createListForMode('doubly', DEFAULT_SONGS);
  state.isPlaying = false;
  state.shuffleEnabled = false;
  refreshShuffleData();
  syncModeUI();
  suggestNextSongId();
  logOp('Initialized DoublyLinkedList with 5 SongNodes');
  renderAll();
  preloadAllPlaylistAudio();
}

function switchMode(newMode) {
  if (state.mode === newMode) return;
  const currentSongs = state.list.toArray().map((n) => ({
    id: n.id,
    name: n.name,
    artist: n.artist,
    duration: n.duration,
    color: n.color,
  }));
  const currentId = state.list.current ? state.list.current.id : null;
  resetMemoryCounter();
  state.mode = newMode;
  state.list = createListForMode(newMode, currentSongs, currentId);
  refreshShuffleData();
  syncModeUI();
  logOp(`Switched to ${newMode.toUpperCase()} Linked List (${state.list.length} nodes)`);
  renderAll();
}

function syncModeUI() {
  modeButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mode === state.mode);
  });
  const labels = {
    singly: 'SINGLY LINKED LIST',
    doubly: 'DOUBLY LINKED LIST',
    circular: 'CIRCULAR LINKED LIST (REPEAT)',
  };
  activeModeBadge.textContent = labels[state.mode];
  if (state.repeatOne) {
    repeatToggleBtn.textContent = '🔂';
    repeatToggleBtn.classList.add('active-toggle');
    repeatToggleBtn.title = 'Repeat One (Single Song Loop) — Click to turn Off';
  } else if (state.mode === 'circular') {
    repeatToggleBtn.textContent = '🔁';
    repeatToggleBtn.classList.add('active-toggle');
    repeatToggleBtn.title = 'Repeat All (Circular) — Click for Repeat One';
  } else {
    repeatToggleBtn.textContent = '🔁';
    repeatToggleBtn.classList.remove('active-toggle');
    repeatToggleBtn.title = 'Repeat Off — Click for Repeat All (Circular)';
  }
  shuffleToggleBtn.classList.toggle('active-toggle', state.shuffleEnabled);
  playbackModeBadge.textContent = state.repeatOne
    ? 'REPEAT ONE (SELF-LOOP)'
    : state.shuffleEnabled
      ? 'SHUFFLE (FISHER-YATES)'
      : 'SEQUENTIAL';

  const prevBlocked = state.mode === 'singly' && !state.shuffleEnabled;
  prevBtn.disabled = prevBlocked;
  prevBtn.title = prevBlocked
    ? 'Previous disabled: Singly Linked List only has next pointers'
    : 'Previous Song';
}

function refreshShuffleData() {
  const nodes = state.list.toArray();
  const anchorId = state.list.current ? state.list.current.id : null;
  state.shuffledOrder = generateShuffledOrder(nodes, anchorId);
  state.shuffleCursor = 0;
}

function renderNodeChain(container, nodes, highlightSlowId = null, highlightFastId = null) {
  container.innerHTML = '';
  if (nodes.length === 0) {
    container.innerHTML = '<p class="muted">Playlist is empty. Add a song node to begin.</p>';
    return;
  }

  const frag = document.createDocumentFragment();
  const tr = state.lastTransition;
  nodes.forEach((node, idx) => {
    const card = document.createElement('div');
    card.className = 'node-card';
    if (state.list.current === node) card.classList.add('is-current');
    if (tr && tr.toId === node.id) card.classList.add('pulse-arrive');
    if (highlightSlowId === node.id) card.classList.add('is-slow');
    if (highlightFastId === node.id) card.classList.add('is-fast');

    const badges = [];
    if (node === state.list.head) badges.push('<span class="ptr-tag ptr-head">HEAD</span>');
    if (node === state.list.tail) badges.push('<span class="ptr-tag ptr-tail">TAIL</span>');
    if (state.list.current === node) badges.push('<span class="ptr-tag ptr-curr">CURRENT</span>');
    if (state.repeatOne && state.list.current === node) {
      badges.push('<span class="ptr-tag ptr-loop1">🔂 SELF-LOOP</span>');
    }
    if (highlightSlowId === node.id) badges.push('<span class="ptr-tag ptr-slow">SLOW</span>');
    if (highlightFastId === node.id) badges.push('<span class="ptr-tag ptr-fast">FAST</span>');

    const prevAddr = node.prev ? node.prev.memoryAddr : 'NULL';
    const nextAddr = node.next ? node.next.memoryAddr : 'NULL';

    card.innerHTML = `
      <div class="node-badges">${badges.join('')}</div>
      <div class="node-top">
        <span>${node.id}</span>
        <span>${node.memoryAddr}</span>
      </div>
      <div class="node-title" title="${node.name}">${node.name}</div>
      <div class="node-artist">${node.artist}</div>
      <div class="node-ptrs">
        <span>prev: ${prevAddr}</span>
        <span>next: ${nextAddr}</span>
      </div>
    `;

    card.addEventListener('click', () => {
      resetAudioToStart();
      state.list.playById(node.id);
      state.isPlaying = true;
      logOp(`playById(${node.id}): O(1) current → ${node.memoryAddr}`);
      renderSidebarPlayer(true);
      renderAll();
      playCurrentNodeAudio(true);
    });

    frag.appendChild(card);

    if (idx < nodes.length - 1) {
      const nextNode = nodes[idx + 1];
      const arrow = document.createElement('div');
      arrow.className = 'chain-arrow';
      if (tr && tr.direction === 'forward' && tr.fromId === node.id && tr.toId === nextNode.id) {
        arrow.classList.add('pulse-forward');
      } else if (tr && tr.direction === 'backward' && tr.fromId === nextNode.id && tr.toId === node.id) {
        arrow.classList.add('pulse-backward');
      }
      arrow.textContent = state.mode === 'singly' ? '→' : '⇄';
      frag.appendChild(arrow);
    }
  });

  if (state.mode === 'circular' && nodes.length > 0) {
    const loop = document.createElement('div');
    loop.className = 'circular-loop-badge';
    if (
      tr &&
      ((tr.direction === 'forward' && tr.fromId === state.list.tail.id && tr.toId === state.list.head.id) ||
        (tr.direction === 'backward' && tr.fromId === state.list.head.id && tr.toId === state.list.tail.id))
    ) {
      loop.classList.add(tr.direction === 'forward' ? 'pulse-forward' : 'pulse-backward');
    }
    loop.textContent = `↺ tail.next → ${state.list.head.id} (HEAD)`;
    frag.appendChild(loop);
  }
  container.appendChild(frag);
  const activeCard = container.querySelector('.node-card.is-current');
  if (activeCard && container === nodeChain) {
    activeCard.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }
}

function renderTrackTable() {
  const query = searchInput.value.trim().toLowerCase();
  const nodes = state.list.toArray().filter(
    (n) =>
      n.name.toLowerCase().includes(query) ||
      n.artist.toLowerCase().includes(query) ||
      n.id.toLowerCase().includes(query)
  );

  trackTableBody.innerHTML = '';
  nodes.forEach((node, idx) => {
    const tr = document.createElement('tr');
    if (state.list.current === node) tr.classList.add('active-row');

    const prevId = node.prev ? node.prev.id : 'NULL';
    const nextId = node.next ? node.next.id : 'NULL';

    tr.innerHTML = `
      <td>${idx + 1}</td>
      <td><code>${node.id}</code></td>
      <td><strong>${node.name}</strong></td>
      <td>${node.artist}</td>
      <td><code>${node.memoryAddr}</code></td>
      <td><code>${prevId} → ${nextId}</code></td>
      <td>${formatTime(node.duration)}</td>
      <td>
        <button class="icon-btn play-row">▶ Play</button>
        <button class="icon-btn danger del-row">✕</button>
      </td>
    `;

    tr.querySelector('.play-row').addEventListener('click', () => {
      resetAudioToStart();
      state.list.playById(node.id);
      state.isPlaying = true;
      logOp(`playById(${node.id}): current = ${node.name}`);
      renderSidebarPlayer(true);
      renderAll();
      playCurrentNodeAudio(true);
    });

    tr.querySelector('.del-row').addEventListener('click', () => {
      const wasActive = state.list.current === node;
      state.list.removeById(node.id);
      refreshShuffleData();
      logOp(`removeById(${node.id}): updated neighboring pointers`);
      if (wasActive) {
        resetAudioToStart();
        if (!state.list.current) {
          state.isPlaying = false;
          audioPlayer.removeAttribute('src');
        } else if (state.isPlaying) {
          playCurrentNodeAudio(true);
        }
      }
      renderAll();
    });

    trackTableBody.appendChild(tr);
  });
}

function renderPlayerBar() {
  const curr = state.list.current;
  if (!curr) {
    npTitle.textContent = 'No Song Selected';
    npArtist.textContent = 'Add a song to play';
    npAddr.textContent = 'NULL';
    npArt.style.background = '#334155';
    totalTime.textContent = '0:00';
    elapsedTime.textContent = '0:00';
    progressFill.style.width = '0%';
    playPauseBtn.textContent = '▶';
    return;
  }

  npTitle.textContent = curr.name;
  npArtist.textContent = curr.artist;
  npAddr.textContent = curr.memoryAddr;
  const info = audioSourceCache.get(curr.id);
  if (info && info.artworkUrl) {
    npArt.style.background = `url(${info.artworkUrl}) center/cover no-repeat`;
    npArt.textContent = '';
  } else {
    npArt.style.background = curr.color;
    npArt.textContent = '♪';
  }
  const effectiveDuration = Number.isFinite(audioPlayer.duration) && audioPlayer.duration > 0
    ? audioPlayer.duration
    : curr.duration;
  totalTime.textContent = formatTime(effectiveDuration);
  elapsedTime.textContent = formatTime(state.elapsed);
  const pct = effectiveDuration > 0 ? Math.min(100, (state.elapsed / effectiveDuration) * 100) : 0;
  progressFill.style.width = `${pct}%`;
  playPauseBtn.textContent = state.isPlaying ? '⏸' : '▶';
}

function renderShuffleComparison() {
  const seq = state.list.toArray();
  const comp = comparePlaybackModes(seq, state.shuffledOrder);

  const metricsEl = document.getElementById('shuffleMetrics');
  metricsEl.innerHTML = `
    <div class="metric-card">
      <div class="metric-label">Sequential Total Hops</div>
      <div class="metric-value">${comp.sequential.totalPointerHops}</div>
    </div>
    <div class="metric-card">
      <div class="metric-label">Shuffle Total List Jumps</div>
      <div class="metric-value">${comp.shuffle.totalPointerHops}</div>
    </div>
    <div class="metric-card">
      <div class="metric-label">Avg Jump Distance (Shuffle)</div>
      <div class="metric-value">${comp.shuffle.avgHopDistance} nodes</div>
    </div>
    <div class="metric-card">
      <div class="metric-label">Max Single Jump</div>
      <div class="metric-value">${comp.shuffle.maxJump} nodes</div>
    </div>
  `;

  const seqList = document.getElementById('seqOrderList');
  const shufList = document.getElementById('shufOrderList');
  seqList.innerHTML = seq.map((n) => `<li>${n.name} <span class="muted">(${n.id})</span></li>`).join('');
  shufList.innerHTML = state.shuffledOrder
    .map((n) => `<li>${n.name} <span class="muted">(${n.id})</span></li>`)
    .join('');

  const tbody = document.getElementById('comparisonTableBody');
  tbody.innerHTML = comp.transitions
    .map(
      (t) => `
    <tr>
      <td>${t.step}</td>
      <td>${t.seqFrom} → ${t.seqTo}</td>
      <td><code>+${t.seqHop}</code></td>
      <td>${t.shufFrom} → ${t.shufTo}</td>
      <td><code>${t.shufHop} nodes</code></td>
    </tr>`
    )
    .join('');
}

function renderCycleLab() {
  const nodes = state.list.toArray();
  const cycleChainEl = document.getElementById('cycleNodeChain');
  const banner = document.getElementById('cycleStatusBanner');
  const traceEl = document.getElementById('cycleTraceList');

  if (!state.cycleResult) {
    renderNodeChain(cycleChainEl, nodes);
    banner.className = 'status-banner';
    banner.textContent = 'Click "Run Detection" or "Step" to inspect Fast & Slow pointers.';
    traceEl.innerHTML = '';
    return;
  }

  const stepObj = state.cycleResult.steps[state.cycleStepIdx] || null;
  renderNodeChain(
    cycleChainEl,
    nodes,
    stepObj ? stepObj.slowId : null,
    stepObj ? stepObj.fastId : null
  );

  if (state.cycleStepIdx >= state.cycleResult.steps.length - 1) {
    if (state.cycleResult.hasCycle) {
      banner.className = 'status-banner cycle-yes';
      banner.textContent = `Cycle Detected! Fast & Slow collided at ${state.cycleResult.meetingNodeId}. Cycle entry node: ${state.cycleResult.cycleEntryId} (${state.cycleResult.cycleEntryName}).`;
    } else {
      banner.className = 'status-banner cycle-no';
      banner.textContent = `No Cycle Detected. Fast pointer reached NULL in ${state.cycleResult.stepsCount} steps.`;
    }
  } else {
    banner.className = 'status-banner';
    banner.textContent = stepObj ? `Step ${stepObj.step}: ${stepObj.note}` : '';
  }

  traceEl.innerHTML = state.cycleResult.steps
    .slice(0, state.cycleStepIdx + 1)
    .map((s) => `<li>[Step ${s.step}] ${s.note}</li>`)
    .join('');
}

function renderAll() {
  const nodes = state.list.toArray();
  playlistStats.textContent = `${state.list.length} songs • ${state.mode} linked list`;
  renderNodeChain(nodeChain, nodes);
  renderTrackTable();
  renderPlayerBar();
  renderSidebarPlayer(false);
  renderShuffleComparison();
  renderCycleLab();
}

// Playback actions
function handleNext() {
  if (state.list.length === 0) return;
  const prevId = state.list.current ? state.list.current.id : null;
  resetAudioToStart();
  if (state.shuffleEnabled && state.shuffledOrder.length > 0) {
    state.shuffleCursor = (state.shuffleCursor + 1) % state.shuffledOrder.length;
    const target = state.shuffledOrder[state.shuffleCursor];
    state.list.playById(target.id);
    triggerWavePulse(prevId, target.id, 'forward');
    logOp(`Shuffle next(): jumped to ${target.name} (${target.id})`);
  } else {
    const moved = state.list.next();
    if (moved) {
      triggerWavePulse(prevId, moved.id, 'forward');
      logOp(`next(): O(1) current = current.next (${moved.id})`);
    } else {
      state.isPlaying = false;
      logOp('next(): reached end of non-circular playlist (NULL)');
    }
  }
  renderAll();
  if (state.isPlaying) {
    playCurrentNodeAudio(true);
  }
}

function handlePrevious() {
  if (state.list.length === 0) return;
  const prevId = state.list.current ? state.list.current.id : null;
  if (state.shuffleEnabled && state.shuffledOrder.length > 0) {
    resetAudioToStart();
    state.shuffleCursor =
      (state.shuffleCursor - 1 + state.shuffledOrder.length) % state.shuffledOrder.length;
    const target = state.shuffledOrder[state.shuffleCursor];
    state.list.playById(target.id);
    triggerWavePulse(prevId, target.id, 'backward');
    logOp(`Shuffle previous(): jumped to ${target.name} (${target.id})`);
  } else {
    if (state.mode === 'singly') {
      logOp('previous(): Blocked — Singly Linked List has no prev pointer');
      return;
    }
    resetAudioToStart();
    const moved = state.list.previous();
    if (moved) {
      triggerWavePulse(prevId, moved.id, 'backward');
      logOp(`previous(): O(1) current.prev → ${moved.id}`);
    } else {
      logOp('previous(): already at HEAD (prev is NULL)');
    }
  }
  renderAll();
  if (state.isPlaying) {
    playCurrentNodeAudio(true);
  }
}

audioPlayer.addEventListener('loadedmetadata', () => {
  if (state.list.current && Number.isFinite(audioPlayer.duration) && audioPlayer.duration > 0) {
    state.list.current.duration = Math.round(audioPlayer.duration);
    renderPlayerBar();
  }
});

audioPlayer.addEventListener('timeupdate', () => {
  if (!isSeeking && activeAudioSongId === (state.list.current && state.list.current.id)) {
    state.elapsed = audioPlayer.currentTime;
    renderPlayerBar();
  }
});

audioPlayer.addEventListener('ended', () => {
  if (state.repeatOne && state.list.current) {
    const curr = state.list.current;
    resetAudioToStart();
    state.isPlaying = true;
    triggerWavePulse(curr.id, curr.id, 'forward');
    logOp(`🔂 Repeat One: replaying "${curr.name}" (${curr.id}) from 0:00`);
    renderAll();
    playCurrentNodeAudio(true);
    return;
  }
  handleNext();
});

// Event Listeners
modeButtons.forEach((btn) => {
  btn.addEventListener('click', () => switchMode(btn.dataset.mode));
});

function insertSongFromForm(insertMode) {
  const id = document.getElementById('songIdInput').value.trim();
  const name = document.getElementById('songNameInput').value.trim();
  const artist = document.getElementById('songArtistInput').value.trim();
  const duration = Number(document.getElementById('songDurationInput').value) || 200;
  if (!id || !name || !artist) return;

  if (state.list.hasId(id)) {
    logOp(`Duplicate ID "${id}" rejected — each SongNode needs a unique ID`);
    return;
  }

  const fileInput = document.getElementById('songFileInput');
  const file = fileInput && fileInput.files && fileInput.files[0];

  let node;
  if (insertMode === 'prepend' && typeof state.list.prepend === 'function') {
    node = state.list.prepend({ id, name, artist, duration });
    logOp(`prepend(${node.id}): O(1) new HEAD at ${node.memoryAddr}`);
  } else if (insertMode === 'afterCurrent') {
    node = state.list.insertAfterCurrent({ id, name, artist, duration });
    logOp(`insertAfterCurrent(${node.id}): O(1) Play Next at ${node.memoryAddr}`);
  } else {
    node = state.list.append({ id, name, artist, duration });
    logOp(`append(${node.id}): O(1) allocated at ${node.memoryAddr}`);
  }

  if (file) {
    const objectUrl = URL.createObjectURL(file);
    audioSourceCache.set(node.id, { audioUrl: objectUrl, artworkUrl: null });
    logOp(`Attached local audio file "${file.name}" to ${node.id}`);
  } else {
    resolveAudioForNode(node);
  }

  refreshShuffleData();
  document.getElementById('addSongForm').reset();
  document.getElementById('songDurationInput').value = 200;
  suggestNextSongId();
  renderAll();
}

document.getElementById('addSongForm').addEventListener('submit', (e) => {
  e.preventDefault();
  insertSongFromForm('append');
});

document.getElementById('prependBtn').addEventListener('click', () => {
  insertSongFromForm('prepend');
});

document.getElementById('playNextInsertBtn').addEventListener('click', () => {
  insertSongFromForm('afterCurrent');
});

const progressBar = document.getElementById('progressBar');

function seekFromClientX(clientX) {
  if (!state.list.current) return;
  const rect = progressBar.getBoundingClientRect();
  const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  const dur = Number.isFinite(audioPlayer.duration) && audioPlayer.duration > 0
    ? audioPlayer.duration
    : state.list.current.duration;
  const targetTime = ratio * dur;
  state.elapsed = targetTime;
  if (audioPlayer.src) {
    audioPlayer.currentTime = targetTime;
  }
  renderPlayerBar();
}

progressBar.addEventListener('pointerdown', (e) => {
  if (!state.list.current) return;
  isSeeking = true;
  progressBar.classList.add('is-dragging');
  progressBar.setPointerCapture(e.pointerId);
  seekFromClientX(e.clientX);
});

progressBar.addEventListener('pointermove', (e) => {
  if (!isSeeking) return;
  seekFromClientX(e.clientX);
});

progressBar.addEventListener('pointerup', (e) => {
  if (!isSeeking) return;
  isSeeking = false;
  progressBar.classList.remove('is-dragging');
  if (progressBar.hasPointerCapture(e.pointerId)) {
    progressBar.releasePointerCapture(e.pointerId);
  }
  seekFromClientX(e.clientX);
});

document.getElementById('volumeSlider').addEventListener('input', (e) => {
  audioPlayer.volume = Number(e.target.value);
});

document.getElementById('reverseBtn').addEventListener('click', () => {
  state.list.reverse();
  refreshShuffleData();
  logOp(`reverse(): O(n) in-place pointer reversal (${state.mode})`);
  renderAll();
});

document.getElementById('resetDemoBtn').addEventListener('click', initDemo);
document.getElementById('clearLogBtn').addEventListener('click', () => (opLog.innerHTML = ''));
searchInput.addEventListener('input', renderTrackTable);

playPauseBtn.addEventListener('click', () => {
  if (!state.list.current) return;
  state.isPlaying = !state.isPlaying;
  if (state.isPlaying) {
    playCurrentNodeAudio();
  } else {
    audioPlayer.pause();
  }
  renderPlayerBar();
  renderSidebarPlayer(false);
});

nextBtn.addEventListener('click', handleNext);
prevBtn.addEventListener('click', handlePrevious);

shuffleToggleBtn.addEventListener('click', () => {
  state.shuffleEnabled = !state.shuffleEnabled;
  if (state.shuffleEnabled) refreshShuffleData();
  syncModeUI();
  logOp(`Shuffle ${state.shuffleEnabled ? 'ENABLED (Fisher-Yates)' : 'DISABLED (Sequential)'}`);
});

repeatToggleBtn.addEventListener('click', () => {
  if (!state.repeatOne && state.mode !== 'circular') {
    // Off -> Repeat All (Circular)
    state.repeatOne = false;
    switchMode('circular');
  } else if (!state.repeatOne && state.mode === 'circular') {
    // Repeat All -> Repeat One (Single Song Self-Loop)
    state.repeatOne = true;
    syncModeUI();
    logOp('🔂 Repeat One ENABLED (single-song self-loop)');
    renderAll();
  } else {
    // Repeat One -> Off (Doubly)
    state.repeatOne = false;
    if (state.mode === 'circular') {
      switchMode('doubly');
    } else {
      syncModeUI();
      renderAll();
    }
    logOp('Repeat mode OFF');
  }
});

document.getElementById('reshuffleBtn').addEventListener('click', () => {
  refreshShuffleData();
  logOp('Generated new Fisher-Yates shuffle permutation');
  renderShuffleComparison();
});

// Tabs
document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(`tab-${tab.dataset.tab}`).classList.add('active');
  });
});

// Cycle Detection Lab
function computeCycleDetection() {
  const injectRho = document.getElementById('rhoCycleToggle').checked;
  const nodes = state.list.toArray();
  if (nodes.length === 0) return;

  if (injectRho && state.mode !== 'circular' && nodes.length >= 2) {
    const savedTailNext = state.list.tail.next;
    state.list.tail.next = nodes[1]; // Temporary rho cycle to node index 1
    state.cycleResult = detectCycleWithSteps(state.list.head);
    state.list.tail.next = savedTailNext; // Restore immediately so list stays safe
  } else {
    state.cycleResult = detectCycleWithSteps(state.list.head);
  }
}

document.getElementById('runCycleBtn').addEventListener('click', () => {
  computeCycleDetection();
  state.cycleStepIdx = state.cycleResult.steps.length - 1;
  logOp(
    `Floyd's Cycle Detection: hasCycle=${state.cycleResult.hasCycle} (${state.cycleResult.stepsCount} steps)`
  );
  renderCycleLab();
});

document.getElementById('stepCycleBtn').addEventListener('click', () => {
  if (!state.cycleResult) {
    computeCycleDetection();
    state.cycleStepIdx = 0;
  } else if (state.cycleStepIdx < state.cycleResult.steps.length - 1) {
    state.cycleStepIdx++;
  }
  renderCycleLab();
});

document.getElementById('resetCycleBtn').addEventListener('click', () => {
  state.cycleResult = null;
  state.cycleStepIdx = -1;
  renderCycleLab();
});

document.addEventListener('keydown', (e) => {
  const tag = document.activeElement && document.activeElement.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;

  if (e.code === 'Space') {
    e.preventDefault();
    playPauseBtn.click();
  } else if (e.code === 'ArrowRight') {
    e.preventDefault();
    handleNext();
  } else if (e.code === 'ArrowLeft' && !prevBtn.disabled) {
    e.preventDefault();
    handlePrevious();
  }
});

initDemo();
