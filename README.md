# Website Highlight Saver Chrome Extension

A Chrome extension that allows users to highlight text on any webpage and save it locally, with an optional AI-powered summarization feature.

---

## 🚀 Features

- Highlight text on any webpage
- Contextual popup to save selected text
- Stores highlights using Chrome local storage
- View all saved highlights in a clean popup UI
- Delete highlights easily
- Copy saved text
- Optional AI-based summarization using OpenAI API

---

## 🛠️ Tech Stack

- JavaScript (ES6+)
- HTML5, CSS3
- Chrome Extension APIs (Manifest V3)
- Chrome Local Storage
- OpenAI API (optional)

---

## 📂 Project Structure

```
website-highlight-saver/
├── manifest.json
├── background.js
├── content.js
├── popup.html
├── popup.css
├── popup.js
```


---

## ⚙️ How It Works

1. User selects text on any webpage
2. A small popup appears near the selection
3. Clicking "Save" stores the highlight locally
4. All highlights can be viewed from the extension popup
5. Users can delete or copy highlights
6. Optional: Generate summary using OpenAI API

---

## 🧠 AI Integration (Optional)

- Users can add their OpenAI API key inside the extension popup
- Click "Summarize" to generate a short summary of the highlight
- This feature is optional and can be used only when needed

---

## 🧪 How to Run Locally

1. Download or clone this repository
2. Open Chrome and go to:

```
chrome://extensions
```


3. Enable **Developer Mode**
4. Click **Load Unpacked**
5. Select this project folder

---

## 📌 Notes

- Data is stored locally using Chrome storage
- No backend server is required
- AI feature requires an API key

---

## 👨‍💻 Author

Badal Tomar

---
