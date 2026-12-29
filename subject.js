import { subscribePortalData, countChapterItems } from "./data.js";

const SUBJECT_ICONS = {
  chemistry: `<svg viewBox="0 0 24 24" fill="none" stroke="#111111" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6"/><path d="M10 3v6l-5.2 9.2A2 2 0 0 0 6.5 21h11a2 2 0 0 0 1.7-2.8L14 9V3"/><path d="M6.5 15h11"/></svg>`,
  physics: `<svg viewBox="0 0 24 24" fill="none" stroke="#111111" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="2"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(30 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(-30 12 12)"/></svg>`,
  biology: `<svg viewBox="0 0 24 24" fill="none" stroke="#111111" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22V10"/><path d="M12 13c-4.5 0-7-2.5-7-7 4.5 0 7 2.5 7 7Z"/><path d="M12 10c4.5 0 7-2.5 7-7-4.5 0-7 2.5-7 7Z"/></svg>`
};

document.addEventListener("DOMContentLoaded", () => {
  const params = new URLSearchParams(window.location.search);
  const subjectKey = (params.get("subject") || "chemistry").toLowerCase();

  const chaptersList = document.getElementById("chaptersList");
  const searchInput = document.getElementById("chapterSearchInput");
  let chapters = [];
  let currentSubjectName = "Subject";

  function renderChapters(filterText = "") {
    const query = filterText.trim().toLowerCase();
    const filtered = query
      ? chapters.filter((ch) => ch.title.toLowerCase().includes(query))
      : chapters;

    if (chapters.length === 0) {
      chaptersList.innerHTML = `
        <div class="empty-state">
          No chapters added yet for ${currentSubjectName}.
          <a href="admin.html">Open Admin Panel</a> to add chapters.
        </div>
      `;
      return;
    }

    if (filtered.length === 0) {
      chaptersList.innerHTML = `
        <div class="empty-state">
          No chapters match "${escapeHtml(filterText)}".
        </div>
      `;
      return;
    }

    chaptersList.innerHTML = filtered
      .map((chapter) => {
        const originalIndex = chapters.indexOf(chapter) + 1;
        const { lectureCount, dppCount } = countChapterItems(chapter);
        return `
          <article class="chapter-row">
            <div class="chapter-left">
              <span class="chapter-number">${originalIndex}</span>
              <span class="chapter-divider" aria-hidden="true"></span>
              <h2 class="chapter-title">${escapeHtml(chapter.title)}</h2>
            </div>
            <div class="chapter-right">
              <span class="count-pill">
                <svg viewBox="0 0 24 24" fill="none" stroke="#111111" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                  <polyline points="14 2 14 8 20 8"/>
                  <line x1="8" y1="13" x2="16" y2="13"/>
                  <line x1="8" y1="17" x2="14" y2="17"/>
                </svg>
                ${lectureCount} Lecture Notes
              </span>
              <span class="count-pill">
                <svg viewBox="0 0 24 24" fill="#111111" aria-hidden="true">
                  <polygon points="6,4 20,12 6,20"/>
                </svg>
                ${dppCount} DPP
              </span>
              <button type="button" class="chapter-start-btn" data-chapter-id="${chapter.id}">
                Start Learning <span aria-hidden="true">→</span>
              </button>
            </div>
          </article>
        `;
      })
      .join("");
  }

  subscribePortalData((data) => {
    const subject = data[subjectKey] || data.chemistry;
    currentSubjectName = subject.name;
    chapters = subject.chapters || [];

    document.title = `NEET 2027 - ${subject.name}`;
    document.getElementById("subjectTitle").textContent = subject.name;
    document.getElementById("subjectSubtitle").textContent =
      subject.subtitle || "Explore all chapters and start learning";
    document.getElementById("subjectIconBox").innerHTML =
      SUBJECT_ICONS[subjectKey] || SUBJECT_ICONS.chemistry;

    renderChapters(searchInput.value);
  });

  searchInput.addEventListener("input", (e) => {
    renderChapters(e.target.value);
  });

  chaptersList.addEventListener("click", (e) => {
    const btn = e.target.closest(".chapter-start-btn");
    if (!btn) return;
    const chapterId = btn.getAttribute("data-chapter-id");
    if (!chapterId) return;
    window.location.href = `chapter.html?subject=${encodeURIComponent(subjectKey)}&chapter=${encodeURIComponent(chapterId)}`;
  });
});

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeAttr(str) {
  return String(str).replace(/"/g, "&quot;");
}
