let bubble = null;
let bubbleVisible = false;
let hideTimer = null;

function createBubble() {
  if (bubble) return bubble;

  bubble = document.createElement("div");
  bubble.id = "highlight-save-bubble";
  bubble.style.position = "fixed";
  bubble.style.zIndex = "2147483647";
  bubble.style.display = "none";
  bubble.style.alignItems = "center";
  bubble.style.gap = "8px";
  bubble.style.padding = "10px 12px";
  bubble.style.borderRadius = "12px";
  bubble.style.background = "#111827";
  bubble.style.color = "#fff";
  bubble.style.boxShadow = "0 10px 30px rgba(0,0,0,0.25)";
  bubble.style.fontFamily = "Inter, Arial, sans-serif";
  bubble.style.fontSize = "13px";
  bubble.style.lineHeight = "1.2";

  const label = document.createElement("span");
  label.textContent = "Save Highlight?";

  const button = document.createElement("button");
  button.textContent = "Save";
  button.style.border = "none";
  button.style.borderRadius = "10px";
  button.style.padding = "8px 12px";
  button.style.cursor = "pointer";
  button.style.background = "#ffffff";
  button.style.color = "#111827";
  button.style.fontWeight = "600";

  button.addEventListener("click", async (e) => {
    e.stopPropagation();

    const selectedText = getSelectedText();
    if (!selectedText) {
      hideBubble();
      return;
    }

    chrome.runtime.sendMessage(
      {
        type: "SAVE_HIGHLIGHT",
        text: selectedText,
        pageTitle: document.title,
        pageUrl: location.href
      },
      (response) => {
        if (response?.ok) {
          button.textContent = "Saved!";
          setTimeout(() => {
            button.textContent = "Save";
            hideBubble();
          }, 700);
          window.getSelection()?.removeAllRanges();
        } else {
          button.textContent = "Error";
          setTimeout(() => {
            button.textContent = "Save";
          }, 1000);
        }
      }
    );
  });

  bubble.appendChild(label);
  bubble.appendChild(button);
  document.documentElement.appendChild(bubble);
  return bubble;
}

function getSelectedText() {
  const selection = window.getSelection();
  return selection ? selection.toString().trim() : "";
}

function getSelectionRect() {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return null;

  const range = selection.getRangeAt(0);
  const rect = range.getBoundingClientRect();

  if (!rect || (rect.width === 0 && rect.height === 0)) return null;
  return rect;
}

function positionBubble(rect) {
  const el = createBubble();
  const padding = 12;

  const bubbleWidth = 170;
  const bubbleHeight = 44;

  let top = rect.top + window.scrollY - bubbleHeight - 12;
  let left = rect.left + window.scrollX + rect.width / 2 - bubbleWidth / 2;

  if (top < window.scrollY + 8) {
    top = rect.bottom + window.scrollY + 12;
  }

  if (left < window.scrollX + 8) {
    left = window.scrollX + 8;
  }

  const maxLeft = window.scrollX + window.innerWidth - bubbleWidth - 8;
  if (left > maxLeft) left = maxLeft;

  el.style.top = `${Math.max(top, window.scrollY + 8)}px`;
  el.style.left = `${Math.max(left, window.scrollX + padding)}px`;
  el.style.width = `${bubbleWidth}px`;
}

function showBubble() {
  const text = getSelectedText();
  const rect = getSelectionRect();

  if (!text || !rect) {
    hideBubble();
    return;
  }

  positionBubble(rect);
  bubble.style.display = "flex";
  bubbleVisible = true;
}

function hideBubble() {
  if (!bubble) return;
  bubble.style.display = "none";
  bubbleVisible = false;
}

function scheduleHide() {
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => {
    if (!bubbleVisible) return;
    const text = getSelectedText();
    if (!text) hideBubble();
  }, 150);
}

document.addEventListener("mouseup", () => {
  setTimeout(showBubble, 0);
});

document.addEventListener("keyup", (e) => {
  if (e.key === "Escape") hideBubble();
  setTimeout(showBubble, 0);
});

document.addEventListener("selectionchange", () => {
  scheduleHide();
});

document.addEventListener("scroll", hideBubble, true);
document.addEventListener("click", (e) => {
  if (bubble && bubble.contains(e.target)) return;
  setTimeout(() => {
    if (!getSelectedText()) hideBubble();
  }, 50);
});

window.addEventListener("resize", hideBubble);