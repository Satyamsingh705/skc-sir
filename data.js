const RTDB_URL =
  "https://skc-sir-website-default-rtdb.asia-southeast1.firebasedatabase.app/portal/neet2027.json";

export const STORAGE_KEY = "neet2027_portal_data";

export const DEFAULT_DATA = {
  chemistry: {
    name: "Chemistry",
    subtitle: "Explore all chapters and start learning",
    chapters: []
  },
  physics: {
    name: "Physics",
    subtitle: "Explore all chapters and start learning",
    chapters: []
  },
  biology: {
    name: "Biology",
    subtitle: "Explore all chapters and start learning",
    chapters: []
  }
};

export function getLocalPortalData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return JSON.parse(JSON.stringify(DEFAULT_DATA));
    return JSON.parse(raw);
  } catch {
    return JSON.parse(JSON.stringify(DEFAULT_DATA));
  }
}

export async function savePortalData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  try {
    await fetch(RTDB_URL, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
  } catch (err) {
    console.error("Failed to save to Realtime Database:", err);
  }
}

export function subscribePortalData(onData) {
  // Immediately render local cache so UI is instant
  onData(getLocalPortalData());

  async function syncFromCloud() {
    try {
      const res = await fetch(RTDB_URL);
      if (!res.ok) return;
      const cloudData = await res.json();
      if (!cloudData) {
        const seed = getLocalPortalData();
        await savePortalData(seed);
        onData(seed);
        return;
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cloudData));
      onData(cloudData);
    } catch (err) {
      console.error("Realtime Database sync error:", err);
    }
  }

  syncFromCloud();
  const intervalId = setInterval(syncFromCloud, 3000);
  return () => clearInterval(intervalId);
}

export async function resetPortalData() {
  const fresh = JSON.parse(JSON.stringify(DEFAULT_DATA));
  await savePortalData(fresh);
  return fresh;
}

export function countChapterItems(chapter) {
  const items = Array.isArray(chapter.items) ? chapter.items : [];
  let lectureCount = 0;
  let dppCount = 0;
  for (const item of items) {
    if (item.type === "lecture" || item.type === "lectures" || item.type === "notes") {
      lectureCount++;
    } else if (item.type === "dpp" || item.type === "dpp_pdf" || item.type === "dpp_videos") {
      dppCount++;
    }
  }
  return { lectureCount, dppCount };
}
