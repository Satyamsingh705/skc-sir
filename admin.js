import {
  subscribePortalData,
  savePortalData,
  resetPortalData,
  countChapterItems
} from "./data.js";

const ADMIN_PASSCODE = "705071";
let currentSubject = "chemistry";
let portalData = null;
const expandedChapters = new Set();

document.addEventListener("DOMContentLoaded", () => {
  const lockOverlay = document.getElementById("adminLockOverlay");
  const lockForm = document.getElementById("adminLockForm");
  const passcodeInput = document.getElementById("adminPasscodeInput");
  const lockError = document.getElementById("adminLockError");

  if (sessionStorage.getItem("admin_unlocked") === "true") {
    lockOverlay.classList.add("hidden");
  }

  lockForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (passcodeInput.value.trim() === ADMIN_PASSCODE) {
      sessionStorage.setItem("admin_unlocked", "true");
      lockOverlay.classList.add("hidden");
      lockError.textContent = "";
    } else {
      lockError.textContent = "Incorrect passcode. Try again.";
      passcodeInput.value = "";
      passcodeInput.focus();
    }
  });
  const tabButtons = document.querySelectorAll(".tab-btn");
  const addChapterForm = document.getElementById("addChapterForm");
  const addItemForm = document.getElementById("addItemForm");
  const resetDataBtn = document.getElementById("resetDataBtn");
  const adminChapterSearch = document.getElementById("adminChapterSearch");

  adminChapterSearch.addEventListener("input", () => {
    renderAdmin();
  });

  const itemTypeSelect = document.getElementById("itemTypeSelect");
  const itemThumbInput = document.getElementById("itemThumbInput");

  const NOTES_DEFAULT_THUMB =
    "https://www.blogger.com/blog/post/edit/3801978983426658133/8671352213520068869#";
  const DPP_DEFAULT_THUMB =
    "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhSZtKZq0cup9Kp5NJqpoVUc3kEGxuoebUg1VQHdMNSaHRZaRmXW1OvL8WHVmOTKkaUTfq7aqSjamVQouQYRqE1YCeJ2Z0yXD_kHCdyF4SMUe87BhHmNeyd-o16eD8HYv9iszqHJ-ys-tvd9OqsIhQK8c0VdWoPXQaGj3PtZYyolh1anjYIVFZEpgFxuf-v/s1600/image.png";

  itemTypeSelect.addEventListener("change", () => {
    const val = itemTypeSelect.value;
    if (val === "notes") {
      itemThumbInput.value = NOTES_DEFAULT_THUMB;
    } else if (val === "dpp_pdf" || val === "dpp_videos") {
      itemThumbInput.value = DPP_DEFAULT_THUMB;
    } else {
      itemThumbInput.value = "";
    }
  });

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      tabButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentSubject = btn.getAttribute("data-subject");
      renderAdmin();
    });
  });

  addChapterForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!portalData) return;
    const input = document.getElementById("chapterTitleInput");
    const title = input.value.trim();
    if (!title) return;

    if (!Array.isArray(portalData[currentSubject].chapters)) {
      portalData[currentSubject].chapters = [];
    }
    portalData[currentSubject].chapters.push({
      id: `${currentSubject}-${Date.now()}`,
      title,
      items: []
    });
    input.value = "";
    renderAdmin();
    await savePortalData(portalData);
  });

  addItemForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!portalData) return;
    const chapterId = document.getElementById("targetChapterSelect").value;
    const type = document.getElementById("itemTypeSelect").value;
    const titleInput = document.getElementById("itemTitleInput");
    const urlInput = document.getElementById("itemUrlInput");
    const thumbInput = document.getElementById("itemThumbInput");

    const title = titleInput.value.trim();
    const url = urlInput.value.trim();
    const thumbnail = thumbInput.value.trim();
    if (!chapterId || !title || !url || !thumbnail) return;

    const chapter = portalData[currentSubject].chapters.find((c) => c.id === chapterId);
    if (!chapter) return;

    if (!Array.isArray(chapter.items)) {
      chapter.items = [];
    }
    const newItem = {
      id: `item-${Date.now()}`,
      type,
      title,
      url
    };
    if (thumbnail) {
      newItem.thumbnail = thumbnail;
    }
    chapter.items.push(newItem);
    titleInput.value = "";
    urlInput.value = "";
    if (thumbInput) thumbInput.value = "";
    renderAdmin();
    await savePortalData(portalData);
  });

  resetDataBtn.addEventListener("click", async () => {
    if (!confirm("Reset all subjects and chapters to default sample data?")) return;
    portalData = await resetPortalData();
    renderAdmin();
  });

  subscribePortalData((data) => {
    portalData = data;
    renderAdmin();
  });
});

function renderAdmin() {
  if (!portalData) return;
  const subject = portalData[currentSubject];
  const chapters = subject.chapters || [];

  document.getElementById("previewSubjectLink").href = `subject.html?subject=${currentSubject}`;
  document.getElementById("monitorTitle").textContent = `${subject.name} Chapters`;

  let totalLectures = 0;
  let totalDpps = 0;
  chapters.forEach((ch) => {
    const { lectureCount, dppCount } = countChapterItems(ch);
    totalLectures += lectureCount;
    totalDpps += dppCount;
  });

  document.getElementById("statChapters").textContent = chapters.length;
  document.getElementById("statLectures").textContent = totalLectures;
  document.getElementById("statDpps").textContent = totalDpps;

  // Populate chapter dropdown (preserve current selection)
  const select = document.getElementById("targetChapterSelect");
  const prevSelected = select.value;
  select.innerHTML = chapters.length
    ? chapters.map((c, i) => `<option value="${c.id}">${i + 1}. ${escapeHtml(c.title)}</option>`).join("")
    : `<option value="">No chapters available</option>`;
  if (prevSelected && chapters.some((c) => c.id === prevSelected)) {
    select.value = prevSelected;
  }

  // Render chapters & items (filtered by search)
  const listEl = document.getElementById("adminChaptersList");
  const searchQuery = (document.getElementById("adminChapterSearch")?.value || "")
    .trim()
    .toLowerCase();
  const filteredChapters = searchQuery
    ? chapters.filter(
        (c) =>
          c.title.toLowerCase().includes(searchQuery) ||
          (c.items || []).some((item) => item.title.toLowerCase().includes(searchQuery))
      )
    : chapters;

  if (chapters.length === 0) {
    listEl.innerHTML = `<p style="color:#666;">No chapters yet. Add one above.</p>`;
    return;
  }

  if (filteredChapters.length === 0) {
    listEl.innerHTML = `<p style="color:#666;">No chapters or files match "${escapeHtml(searchQuery)}".</p>`;
    return;
  }

  listEl.innerHTML = filteredChapters
    .map((ch) => {
      const idx = chapters.indexOf(ch);
      const { lectureCount, dppCount } = countChapterItems(ch);
      const chapterMatchesTitle = searchQuery && ch.title.toLowerCase().includes(searchQuery);
      const visibleItems =
        searchQuery && !chapterMatchesTitle
          ? (ch.items || []).filter((item) => item.title.toLowerCase().includes(searchQuery))
          : ch.items || [];
      const typeLabels = {
        lecture: "Lectures",
        lectures: "Lectures",
        notes: "Notes",
        dpp: "DPP",
        dpp_pdf: "DPP PDF",
        dpp_videos: "DPP Videos"
      };
      const itemsHtml = visibleItems.length
        ? visibleItems
            .map(
              (item) => `
              <div class="admin-item-row">
                <div>
                  <span class="item-badge ${item.type}">${typeLabels[item.type] || item.type}</span>
                  <strong>${escapeHtml(item.title)}</strong>
                  <a href="${escapeAttr(item.url)}" target="_blank" rel="noopener noreferrer" class="item-link">Drive Link ↗</a>
                </div>
                <div>
                  <button type="button" class="edit-btn" onclick="editItem('${ch.id}', '${item.id}')">Edit</button>
                  <button type="button" class="delete-btn" onclick="deleteItem('${ch.id}', '${item.id}')">Remove</button>
                </div>
              </div>`
            )
            .join("")
        : `<p style="font-size:0.85rem;color:#777;">No lecture notes or DPPs attached yet.</p>`;

      const isOpen = expandedChapters.has(ch.id) || (searchQuery && !chapterMatchesTitle);
      return `
        <div class="admin-chapter-card${isOpen ? " open" : ""}" data-chapter-id="${ch.id}">
          <div class="admin-chapter-top">
            <div>
              <div class="admin-chapter-name">${idx + 1}. ${escapeHtml(ch.title)}</div>
              <div class="admin-chapter-counts">${lectureCount} Lecture Notes • ${dppCount} DPP</div>
            </div>
            <div class="admin-chapter-actions">
              <button type="button" class="toggle-chapter-btn" onclick="toggleChapter('${ch.id}')" aria-label="Toggle chapter items">▾</button>
              <button type="button" class="delete-btn" onclick="deleteChapter('${ch.id}')">Delete Chapter</button>
            </div>
          </div>
          <div class="admin-items-list">${itemsHtml}</div>
        </div>
      `;
    })
    .join("");
}

let editingTarget = null;

window.editItem = function (chapterId, itemId) {
  if (!portalData) return;
  const chapter = portalData[currentSubject].chapters.find((c) => c.id === chapterId);
  if (!chapter) return;
  const item = (chapter.items || []).find((i) => i.id === itemId);
  if (!item) return;

  editingTarget = { chapterId, itemId };
  document.getElementById("editTypeSelect").value = item.type === "lecture" ? "lectures" : item.type;
  document.getElementById("editTitleInput").value = item.title || "";
  document.getElementById("editUrlInput").value = item.url || "";
  document.getElementById("editThumbInput").value = item.thumbnail || "";

  const modal = document.getElementById("editModal");
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
};

document.getElementById("closeEditModalBtn").addEventListener("click", () => {
  const modal = document.getElementById("editModal");
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  editingTarget = null;
});

document.getElementById("editItemForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!portalData || !editingTarget) return;
  const chapter = portalData[currentSubject].chapters.find((c) => c.id === editingTarget.chapterId);
  if (!chapter) return;
  const item = (chapter.items || []).find((i) => i.id === editingTarget.itemId);
  if (!item) return;

  item.type = document.getElementById("editTypeSelect").value;
  item.title = document.getElementById("editTitleInput").value.trim();
  item.url = document.getElementById("editUrlInput").value.trim();
  item.thumbnail = document.getElementById("editThumbInput").value.trim();

  const modal = document.getElementById("editModal");
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  editingTarget = null;

  renderAdmin();
  await savePortalData(portalData);
});

window.toggleChapter = function (chapterId) {
  if (expandedChapters.has(chapterId)) {
    expandedChapters.delete(chapterId);
  } else {
    expandedChapters.add(chapterId);
  }
  renderAdmin();
};

window.deleteChapter = async function (chapterId) {
  if (!portalData) return;
  if (!confirm("Are you sure you want to delete this chapter?")) return;
  portalData[currentSubject].chapters = portalData[currentSubject].chapters.filter(
    (c) => c.id !== chapterId
  );
  renderAdmin();
  await savePortalData(portalData);
};

window.deleteItem = async function (chapterId, itemId) {
  if (!portalData) return;
  if (!confirm("Are you sure you want to delete this item?")) return;
  const chapter = portalData[currentSubject].chapters.find((c) => c.id === chapterId);
  if (!chapter) return;
  chapter.items = chapter.items.filter((i) => i.id !== itemId);
  renderAdmin();
  await savePortalData(portalData);
};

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
