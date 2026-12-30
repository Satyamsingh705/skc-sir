import { subscribePortalData } from "./data.js";

const TAB_LABELS = {
  lectures: "Lectures",
  notes: "Notes",
  dpp: "DPP",
  dpp_pdf: "DPP PDF",
  dpp_videos: "DPP Videos"
};

document.addEventListener("DOMContentLoaded", () => {
  const params = new URLSearchParams(window.location.search);
  const subjectKey = (params.get("subject") || "chemistry").toLowerCase();
  const chapterId = params.get("chapter");

  document.getElementById("backToSubject").href = `subject.html?subject=${encodeURIComponent(subjectKey)}`;

  let activeTab = "lectures";
  let hasAutoSelectedTab = false;
  let currentChapter = null;
  const tabButtons = document.querySelectorAll(".tab-item");
  const container = document.getElementById("resourcesContainer");
  const contentSearchInput = document.getElementById("chapterContentSearch");

  contentSearchInput.addEventListener("input", () => {
    renderResources();
  });

  function matchesTab(item, tab) {
    if (tab === "lectures") return item.type === "lectures" || item.type === "lecture";
    return item.type === tab;
  }

  function renderResources() {
    if (!currentChapter) {
      container.innerHTML = `<div class="empty-tab">Chapter not found.</div>`;
      return;
    }

    const allTabItems = (currentChapter.items || []).filter((item) => matchesTab(item, activeTab));
    const query = (contentSearchInput?.value || "").trim().toLowerCase();
    const items = query
      ? allTabItems.filter((item) => item.title.toLowerCase().includes(query))
      : allTabItems;

    if (allTabItems.length === 0) {
      container.innerHTML = `<div class="empty-tab">No ${TAB_LABELS[activeTab]} uploaded for this chapter yet.</div>`;
      return;
    }

    if (items.length === 0) {
      container.innerHTML = `<div class="empty-tab">No ${TAB_LABELS[activeTab]} match "${escapeHtml(query)}".</div>`;
      return;
    }

    const defaultThumb =
      activeTab === "notes"
        ? "notes-thumb.jpg"
        : activeTab === "dpp_pdf" || activeTab === "dpp_videos"
        ? "dpp.jpg"
        : "lecture-thumb.jpg";

    container.innerHTML = items
      .map(
        (item) => `
        <button type="button" class="resource-card" data-url="${escapeAttr(item.url)}" data-title="${escapeAttr(item.title)}">
          <div class="resource-card-left">
            <div class="resource-thumb">
              <img src="${escapeAttr(item.thumbnail ? normalizeThumbnailUrl(item.thumbnail) : defaultThumb)}" alt="" class="thumb-img" onerror="this.src='${defaultThumb}'" />
            </div>
            <div class="resource-info">
              <div class="resource-title">${
                activeTab === "dpp_pdf"
                  ? escapeHtml(item.title).replace(/\b(Solutions?)\b/gi, '<span class="highlight-solution">$1</span>')
                  : escapeHtml(item.title)
              }</div>
            </div>
          </div>
          <div class="resource-check" aria-hidden="true">↗</div>
        </button>
      `
      )
      .join("");
  }

  subscribePortalData((data) => {
    const subject = data[subjectKey] || data.chemistry;
    const chapters = subject.chapters || [];
    currentChapter = chapters.find((c) => c.id === chapterId) || chapters[0] || null;

    if (!currentChapter) {
      document.getElementById("chapterHeading").textContent = subject.name;
    } else {
      document.title = `${currentChapter.title} - NEET 2027`;
      document.getElementById("chapterHeading").textContent = `${subject.name}: ${currentChapter.title}`;

      if (!hasAutoSelectedTab) {
        hasAutoSelectedTab = true;
        const tabOrder = ["lectures", "notes", "dpp_pdf", "dpp_videos"];
        const firstNonEmpty = tabOrder.find((tab) =>
          (currentChapter.items || []).some((item) => matchesTab(item, tab))
        );
        if (firstNonEmpty && firstNonEmpty !== activeTab) {
          activeTab = firstNonEmpty;
          tabButtons.forEach((b) => {
            b.classList.toggle("active", b.getAttribute("data-tab") === activeTab);
          });
        }
      }
    }

    renderResources();
  });

  const viewer = document.getElementById("fullscreenViewer");
  const viewerFrame = document.getElementById("viewerFrame");
  const viewerTitle = document.getElementById("viewerTitle");
  const closeViewerBtn = document.getElementById("closeViewerBtn");

  function openFullscreenViewer(url, title) {
    viewerTitle.textContent = title;
    viewerFrame.src = url;
    viewer.classList.add("open");
    viewer.setAttribute("aria-hidden", "false");
    if (viewer.requestFullscreen) {
      viewer.requestFullscreen().catch(() => {});
    }
  }

  function closeFullscreenViewer() {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    viewer.classList.remove("open");
    viewer.setAttribute("aria-hidden", "true");
    viewerFrame.src = "";
  }

  container.addEventListener("click", (e) => {
    const card = e.target.closest(".resource-card");
    if (!card) return;
    const url = card.getAttribute("data-url");
    if (url) {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  });

  closeViewerBtn.addEventListener("click", closeFullscreenViewer);

  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement && viewer.classList.contains("open")) {
      closeFullscreenViewer();
    }
  });

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      tabButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeTab = btn.getAttribute("data-tab");
      renderResources();
    });
  });

  renderResources();
});

function normalizeThumbnailUrl(url) {
  if (!url) return "lecture-thumb.jpg";
  const fileMatch = url.match(/drive\.google\.com\/file\/d\/([^/]+)/);
  if (fileMatch && fileMatch[1]) {
    return `https://lh3.googleusercontent.com/d/${fileMatch[1]}`;
  }
  const idMatch = url.match(/drive\.google\.com\/.*[?&]id=([^&]+)/);
  if (idMatch && idMatch[1]) {
    return `https://lh3.googleusercontent.com/d/${idMatch[1]}`;
  }
  return url;
}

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
