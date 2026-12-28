const tracks = [
  {
    id: 1,
    title: "مقطوعة أولى",
    artist: "قائمة نزار تيوب",
    genre: "هادئ",
    cover: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3"
  },
  {
    id: 2,
    title: "إيقاع سريع",
    artist: "قائمة نزار تيوب",
    genre: "حماسي",
    cover: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=400",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3"
  },
  {
    id: 3,
    title: "جلسة مساء",
    artist: "قائمة نزار تيوب",
    genre: "طربي",
    cover: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3"
  }
];

const audio = document.getElementById("audioEngine");
const tracksList = document.getElementById("tracksList");
const favoritesList = document.getElementById("favoritesList");
const playlistsChips = document.getElementById("playlistsChips");
const playlistTracksList = document.getElementById("playlistTracksList");
const searchInput = document.getElementById("searchInput");

let currentIndex = 0;
let activeGenre = "الكل";
let favorites = loadJson("nizar_fav_tracks", []);
let playlists = loadJson("nizar_playlists", { "مفضلة نزار": [] });
let activePlaylist = Object.keys(playlists)[0] || "مفضلة نزار";

function loadJson(key, fallback) {
  try {
    const val = JSON.parse(localStorage.getItem(key) || "null");
    return val ?? fallback;
  } catch (_) {
    return fallback;
  }
}

function saveJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (_) {}
}

const fmt = (sec) => {
  if (!Number.isFinite(sec)) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
};

function renderTrackRow(t, extraAction = "") {
  const isPlaying = tracks[currentIndex]?.id === t.id;
  return `
    <div class="track-row ${isPlaying ? "playing" : ""}">
      <div class="track-main" onclick="playById(${t.id})">
        <img src="${t.cover}" alt="${t.title}" />
        <div>
          <div class="track-title">${t.title}</div>
          <div class="track-artist">${t.artist} · ${t.genre}</div>
        </div>
      </div>
      ${extraAction}
    </div>
  `;
}

function renderTracks() {
  const q = searchInput.value.trim().toLowerCase();
  const filtered = tracks.filter((t) => {
    const matchGenre = activeGenre === "الكل" || t.genre === activeGenre;
    const matchQuery = !q || t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q);
    return matchGenre && matchQuery;
  });

  tracksList.innerHTML = filtered.length
    ? filtered.map((t) => renderTrackRow(t, `<button class="mini-btn" type="button" onclick="quickAddToPlaylist(${t.id})">+ قائمة</button>`)).join("")
    : `<p style="padding:0 16px;color:#aaa">لا توجد مقاطع مطابقة.</p>`;

  const favItems = tracks.filter((t) => favorites.includes(t.id));
  favoritesList.innerHTML = favItems.length
    ? favItems.map((t) => renderTrackRow(t)).join("")
    : `<p style="padding:0 16px;color:#aaa">لا توجد أغاني في المفضلة بعد.</p>`;

  renderPlaylists();
}

function renderPlaylists() {
  const names = Object.keys(playlists);
  if (!names.length) {
    playlists["مفضلة نزار"] = [];
    activePlaylist = "مفضلة نزار";
    saveJson("nizar_playlists", playlists);
  } else if (!playlists[activePlaylist]) {
    activePlaylist = names[0];
  }

  playlistsChips.innerHTML = Object.keys(playlists).map((name) => `
    <button class="chip ${name === activePlaylist ? "active" : ""}" type="button" onclick="selectPlaylist('${name.replace(/'/g, "\\'")}')">${name}</button>
  `).join("");

  const ids = playlists[activePlaylist] || [];
  const items = tracks.filter((t) => ids.includes(t.id));
  playlistTracksList.innerHTML = items.length
    ? items.map((t) => renderTrackRow(t, `<button class="mini-btn" type="button" onclick="removeFromPlaylist(${t.id})">إزالة</button>`)).join("")
    : `<p style="padding:0 16px;color:#aaa">القائمة "${activePlaylist}" فارغة حالياً.</p>`;
}

window.selectPlaylist = (name) => {
  activePlaylist = name;
  renderPlaylists();
};

window.quickAddToPlaylist = (trackId) => {
  const names = Object.keys(playlists);
  const chosen = prompt(`أدخل اسم القائمة لإضافة المقطع:\n(${names.join(" ، ")})`, activePlaylist);
  if (!chosen || !chosen.trim()) return;
  const name = chosen.trim();
  if (!playlists[name]) playlists[name] = [];
  if (!playlists[name].includes(trackId)) playlists[name].push(trackId);
  activePlaylist = name;
  saveJson("nizar_playlists", playlists);
  renderPlaylists();
};

window.removeFromPlaylist = (trackId) => {
  playlists[activePlaylist] = (playlists[activePlaylist] || []).filter((id) => id !== trackId);
  saveJson("nizar_playlists", playlists);
  renderPlaylists();
};

document.getElementById("createPlaylistBtn").onclick = () => {
  const input = document.getElementById("newPlaylistName");
  const name = input.value.trim();
  if (!name) return;
  if (!playlists[name]) playlists[name] = [];
  activePlaylist = name;
  input.value = "";
  saveJson("nizar_playlists", playlists);
  renderPlaylists();
};

document.getElementById("addToPlaylistBtn").onclick = () => {
  const current = tracks[currentIndex];
  if (current) window.quickAddToPlaylist(current.id);
};

function loadTrack(index, autoplay = false) {
  if (!tracks.length) return;
  currentIndex = (index + tracks.length) % tracks.length;
  const t = tracks[currentIndex];
  audio.src = t.src;

  ["miniTitle", "fullTitle"].forEach((id) => { document.getElementById(id).textContent = t.title; });
  ["miniArtist", "fullArtist"].forEach((id) => { document.getElementById(id).textContent = t.artist; });
  ["miniCover", "fullCover"].forEach((id) => { document.getElementById(id).src = t.cover; });

  updateFavIcon();
  renderTracks();

  if (autoplay) {
    audio.play().catch(() => {
      document.getElementById("miniArtist").textContent = "اضغط تشغيل لبدء الصوت";
    });
  }
}

window.playById = (id) => {
  const idx = tracks.findIndex((t) => t.id === id);
  if (idx !== -1) loadTrack(idx, true);
};

function togglePlay() {
  if (!audio.src) return loadTrack(0, true);
  if (audio.paused) audio.play().catch(() => {});
  else audio.pause();
}

function updatePlayIcons() {
  const icon = audio.paused ? "▶" : "⏸";
  document.getElementById("miniPlayBtn").textContent = icon;
  document.getElementById("playBtn").textContent = icon;
}

function updateFavIcon() {
  const id = tracks[currentIndex]?.id;
  document.getElementById("favBtn").textContent = favorites.includes(id) ? "♥" : "♡";
}

document.getElementById("miniPlayBtn").onclick = togglePlay;
document.getElementById("playBtn").onclick = togglePlay;
document.getElementById("nextBtn").onclick = () => loadTrack(currentIndex + 1, true);
document.getElementById("prevBtn").onclick = () => loadTrack(currentIndex - 1, true);

document.getElementById("favBtn").onclick = () => {
  const id = tracks[currentIndex]?.id;
  if (!id) return;
  favorites = favorites.includes(id) ? favorites.filter((x) => x !== id) : [...favorites, id];
  saveJson("nizar_fav_tracks", favorites);
  updateFavIcon();
  renderTracks();
};

document.getElementById("openFullPlayer").onclick = () => document.getElementById("fullPlayer").classList.add("open");
document.getElementById("closeFullPlayer").onclick = () => document.getElementById("fullPlayer").classList.remove("open");

audio.addEventListener("play", updatePlayIcons);
audio.addEventListener("pause", updatePlayIcons);
audio.addEventListener("ended", () => loadTrack(currentIndex + 1, true));
audio.addEventListener("error", () => {
  const code = audio.error ? audio.error.code : 0;
  document.getElementById("miniArtist").textContent = `تعذر تشغيل الملف (كود ${code})`;
  updatePlayIcons();
});

audio.addEventListener("timeupdate", () => {
  const seekBar = document.getElementById("seekBar");
  if (audio.duration) seekBar.value = (audio.currentTime / audio.duration) * 100;
  document.getElementById("currentTime").textContent = fmt(audio.currentTime);
  document.getElementById("durationTime").textContent = fmt(audio.duration);
});

document.getElementById("seekBar").addEventListener("input", (e) => {
  if (audio.duration) audio.currentTime = (e.target.value / 100) * audio.duration;
});

searchInput.addEventListener("input", renderTracks);

document.querySelectorAll(".chip[data-genre]").forEach((btn) => {
  btn.onclick = () => {
    document.querySelectorAll(".chip[data-genre]").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeGenre = btn.dataset.genre;
    renderTracks();
  };
});

document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.onclick = () => {
    document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
    document.getElementById(`view-${btn.dataset.view}`).classList.add("active");
  };
});

// رفع ملفات MP3 من الهاتف
const fileInput = document.getElementById("fileInput");
const uploadBtn = document.getElementById("uploadBtn");
uploadBtn.onclick = () => fileInput.click();

fileInput.addEventListener("change", (event) => {
  const files = Array.from(event.target.files || []);
  if (!files.length) return;
  let added = 0;

  files.forEach((file) => {
    let url = "";
    try { url = URL.createObjectURL(file); } catch (_) { return; }
    const rawName = typeof file.name === "string" && file.name.trim() ? file.name : "ملف MP3";
    const cleanTitle = rawName.replace(/\.[^/.]+$/, "");
    tracks.unshift({
      id: Date.now() + Math.floor(Math.random() * 100000),
      title: cleanTitle,
      artist: "ملف من الهاتف",
      genre: "محلي",
      cover: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=400",
      src: url
    });
    added++;
  });

  if (!added) return;
  activeGenre = "الكل";
  renderTracks();
  loadTrack(0, true);
  fileInput.value = "";
});

// تسجيل Service Worker عند التشغيل عبر HTTP/HTTPS
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

loadTrack(0, false);