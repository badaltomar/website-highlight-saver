const listEl = document.getElementById("list");
const emptyEl = document.getElementById("emptyState");
const apiKeyEl = document.getElementById("apiKey");
const saveKeyBtn = document.getElementById("saveKeyBtn");

function sendMessage(message) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(message, (response) => resolve(response));
  });
}

function formatDate(iso) {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short"
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function getDomain(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

async function loadApiKey() {
  const response = await sendMessage({ type: "GET_OPENAI_KEY" });
  if (response?.ok && response.apiKey) {
    apiKeyEl.value = response.apiKey;
  }
}

async function saveApiKey() {
  const apiKey = apiKeyEl.value.trim();
  await sendMessage({ type: "SAVE_OPENAI_KEY", apiKey });
  saveKeyBtn.textContent = "Saved";
  setTimeout(() => (saveKeyBtn.textContent = "Save"), 900);
}

function createItem(highlight) {
  const item = document.createElement("div");
  item.className = "item";

  const meta = document.createElement("div");
  meta.className = "meta";
  meta.innerHTML = `
    <span>${escapeHtml(highlight.pageTitle || "Untitled page")}</span>
    <span>${formatDate(highlight.createdAt)}</span>
  `;

  const source = document.createElement("div");
  source.className = "meta";
  source.innerHTML = `<span>${escapeHtml(getDomain(highlight.pageUrl || ""))}</span><span></span>`;

  const text = document.createElement("div");
  text.className = "text";
  text.textContent = highlight.text;

  const actions = document.createElement("div");
  actions.className = "item-actions";

  const copyBtn = document.createElement("button");
  copyBtn.className = "btn-copy";
  copyBtn.textContent = "Copy";
  copyBtn.addEventListener("click", async () => {
    await navigator.clipboard.writeText(highlight.text);
    copyBtn.textContent = "Copied";
    setTimeout(() => (copyBtn.textContent = "Copy"), 900);
  });

  const summarizeBtn = document.createElement("button");
  summarizeBtn.className = "btn-summarize";
  summarizeBtn.textContent = "Summarize";

  const deleteBtn = document.createElement("button");
  deleteBtn.className = "btn-delete";
  deleteBtn.textContent = "Delete";

  const summaryBox = document.createElement("div");
  summaryBox.className = "summary";

  if (highlight.summary) {
    summaryBox.style.display = "block";
    summaryBox.textContent = highlight.summary;
    summarizeBtn.textContent = "Re-summarize";
  }

  summarizeBtn.addEventListener("click", async () => {
    const oldText = summarizeBtn.textContent;
    summarizeBtn.disabled = true;
    summarizeBtn.textContent = "Working...";

    const keyResponse = await sendMessage({ type: "GET_OPENAI_KEY" });
    const apiKey = keyResponse?.apiKey || "";

    const response = await sendMessage({
      type: "SUMMARIZE_HIGHLIGHT",
      id: highlight.id,
      text: highlight.text,
      apiKey
    });

    summarizeBtn.disabled = false;

    if (response?.ok) {
      summaryBox.style.display = "block";
      summaryBox.textContent = response.summary;
      summarizeBtn.textContent = "Re-summarize";
    } else {
      summarizeBtn.textContent = oldText;
      summaryBox.style.display = "block";
      summaryBox.textContent = response?.error || "Could not summarize.";
    }
  });

  deleteBtn.addEventListener("click", async () => {
    await sendMessage({ type: "DELETE_HIGHLIGHT", id: highlight.id });
    item.remove();
    await renderHighlights();
  });

  actions.appendChild(copyBtn);
  actions.appendChild(summarizeBtn);
  actions.appendChild(deleteBtn);

  item.appendChild(meta);
  item.appendChild(source);
  item.appendChild(text);
  item.appendChild(actions);
  item.appendChild(summaryBox);

  return item;
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function renderHighlights() {
  const response = await sendMessage({ type: "GET_HIGHLIGHTS" });
  const highlights = response?.highlights || [];

  listEl.innerHTML = "";
  emptyEl.style.display = highlights.length ? "none" : "block";

  highlights.forEach((h) => {
    listEl.appendChild(createItem(h));
  });
}

saveKeyBtn.addEventListener("click", saveApiKey);
apiKeyEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter") saveApiKey();
});

(async function init() {
  await loadApiKey();
  await renderHighlights();
})();