const STORAGE_KEY = "highlights";
const OPENAI_KEY = "openaiApiKey";

function getStorage(keys) {
  return new Promise((resolve) => chrome.storage.local.get(keys, resolve));
}

function setStorage(data) {
  return new Promise((resolve) => chrome.storage.local.set(data, resolve));
}

function randomId() {
  if (crypto && crypto.randomUUID) return crypto.randomUUID();
  return `id_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

async function readHighlights() {
  const data = await getStorage([STORAGE_KEY]);
  return Array.isArray(data[STORAGE_KEY]) ? data[STORAGE_KEY] : [];
}

async function writeHighlights(highlights) {
  await setStorage({ [STORAGE_KEY]: highlights });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    try {
      if (message?.type === "SAVE_HIGHLIGHT") {
        const highlights = await readHighlights();

        const item = {
          id: randomId(),
          text: String(message.text || "").trim(),
          pageTitle: message.pageTitle || "",
          pageUrl: message.pageUrl || "",
          createdAt: new Date().toISOString(),
          summary: ""
        };

        if (!item.text) {
          sendResponse({ ok: false, error: "No text selected." });
          return;
        }

        highlights.unshift(item);
        await writeHighlights(highlights);

        sendResponse({ ok: true, item });
        return;
      }

      if (message?.type === "GET_HIGHLIGHTS") {
        const highlights = await readHighlights();
        sendResponse({ ok: true, highlights });
        return;
      }

      if (message?.type === "DELETE_HIGHLIGHT") {
        const highlights = await readHighlights();
        const updated = highlights.filter((h) => h.id !== message.id);
        await writeHighlights(updated);
        sendResponse({ ok: true });
        return;
      }

      if (message?.type === "SAVE_OPENAI_KEY") {
        await setStorage({ [OPENAI_KEY]: message.apiKey || "" });
        sendResponse({ ok: true });
        return;
      }

      if (message?.type === "GET_OPENAI_KEY") {
        const data = await getStorage([OPENAI_KEY]);
        sendResponse({ ok: true, apiKey: data[OPENAI_KEY] || "" });
        return;
      }

      if (message?.type === "SUMMARIZE_HIGHLIGHT") {
        const { id, text, apiKey } = message;

        const key = (apiKey || (await getStorage([OPENAI_KEY]))[OPENAI_KEY] || "").trim();
        if (!key) {
          sendResponse({ ok: false, error: "OpenAI API key is missing." });
          return;
        }

        const cleanText = String(text || "").trim();
        if (!cleanText) {
          sendResponse({ ok: false, error: "Nothing to summarize." });
          return;
        }

        const prompt = `Summarize this webpage highlight in 2-4 short sentences. Keep it clear, professional, and easy to scan:\n\n${cleanText}`;

        const resp = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${key}`
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            messages: [
              { role: "system", content: "You are a concise assistant that writes short summaries." },
              { role: "user", content: prompt }
            ],
            temperature: 0.3
          })
        });

        if (!resp.ok) {
          const errText = await resp.text();
          sendResponse({
            ok: false,
            error: `OpenAI request failed (${resp.status}). ${errText}`
          });
          return;
        }

        const data = await resp.json();
        const summary = data?.choices?.[0]?.message?.content?.trim() || "No summary returned.";

        const highlights = await readHighlights();
        const updated = highlights.map((h) =>
          h.id === id ? { ...h, summary } : h
        );
        await writeHighlights(updated);

        sendResponse({ ok: true, summary });
        return;
      }

      sendResponse({ ok: false, error: "Unknown message type." });
    } catch (error) {
      sendResponse({
        ok: false,
        error: error?.message || "Something went wrong."
      });
    }
  })();

  return true;
});