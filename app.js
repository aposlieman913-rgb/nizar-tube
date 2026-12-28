const searchInput = document.querySelector("#searchInput");
const resultsContainer = document.querySelector("#resultsContainer");
const audioPlayer = document.querySelector("#audioPlayer") || new Audio();
const nowPlayingTitle = document.querySelector("#nowPlayingTitle");
const fileInput = document.querySelector("#fileInput");

let localTracks = [];
let onlineTracks = [];
let searchTimer = null;

function escapeHtml(text = "") {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function searchOnlineMusic(query) {
  const q = query.trim();
  if (!q) return [];

  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=music&limit=20`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("فشل الاتصال بمصدر البحث");

  const data = await res.json();
  return (data.results || [])
    .filter((item) => item.previewUrl)
    .map((item) => ({
      id: `online-${item.trackId}`,
      title: item.trackName || "مقطع بدون عنوان",
      artist: item.artistName || "غير معروف",
      url: item.previewUrl,
      cover: item.artworkUrl100 || "./icon-192.png",
      sourceLabel: "أونلاين (معاينة)"
    }));
}

function renderList(items, statusText = "") {
  if (!resultsContainer) return;

  const statusHtml = statusText
    ? `<p class="status-msg">${escapeHtml(statusText)}</p>`
    : "";

  if (!items.length) {
    resultsContainer.innerHTML = `${statusHtml}<p class="empty-msg">لا توجد نتائج حالياً. جرّب البحث أو أضف ملفات MP3.</p>`;
    return;
  }

  resultsContainer.innerHTML =
    statusHtml +
    items
      .map(
        (track, index) => `
      <div class="track-card" data-index="${index}">
        <img src="${escapeHtml(track.cover)}" alt="" width="56" height="56" />
        <div class="track-info">
          <div class="track-title">${escapeHtml(track.title)}</div>
          <div class="track-meta">${escapeHtml(track.artist)} • ${escapeHtml(track.sourceLabel)}</div>
        </div>
        <button type="button" class="play-btn" data-url="${escapeHtml(track.url)}" data-title="${escapeHtml(track.title)}">
          تشغيل
        </button>
      </div>
    `
      )
      .join("");

  resultsContainer.querySelectorAll(".play-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      playTrack(btn.dataset.url, btn.dataset.title);
    });
  });
}

function playTrack(url, title) {
  if (!url) return;
  audioPlayer.src = url;
  audioPlayer.play().catch((err) => console.error("تعذر التشغيل:", err));
  if (nowPlayingTitle) {
    nowPlayingTitle.textContent = `يعمل الآن: ${title}`;
  }
}

function getCombinedFilteredTracks(query = "") {
  const q = query.trim().toLowerCase();
  const filteredLocal = !q
    ? localTracks
    : localTracks.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.artist.toLowerCase().includes(q)
      );

  return [...filteredLocal, ...onlineTracks];
}

if (fileInput) {
  fileInput.addEventListener("change", (e) => {
    const files = Array.from(e.target.files || []);
    const added = files.map((file, i) => ({
      id: `local-${Date.now()}-${i}`,
      title: file.name.replace(/\.mp3$/i, ""),
      artist: "ملف الهاتف",
      url: URL.createObjectURL(file),
      cover: "./icon-192.png",
      sourceLabel: "محلي"
    }));
    localTracks = [...added, ...localTracks];
    renderList(getCombinedFilteredTracks(searchInput ? searchInput.value : ""), "تمت إضافة الملفات المحلية");
  });
}

if (searchInput) {
  searchInput.addEventListener("input", (e) => {
    const value = e.target.value;
    clearTimeout(searchTimer);

    if (!value.trim()) {
      onlineTracks = [];
      renderList(localTracks);
      return;
    }

    renderList(getCombinedFilteredTracks(value), "جارٍ البحث عبر الإنترنت...");

    searchTimer = setTimeout(async () => {
      try {
        onlineTracks = await searchOnlineMusic(value);
        renderList(getCombinedFilteredTracks(value), `نتائج "${value.trim()}"`);
      } catch (err) {
        console.error(err);
        onlineTracks = [];
        renderList(getCombinedFilteredTracks(value), "تعذر جلب نتائج الإنترنت الآن");
      }
    }, 450);
  });
}

renderList(localTracks);
