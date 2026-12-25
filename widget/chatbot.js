
(function () {
  "use strict";

  const CONFIG = window.MUNAF_CHATBOT_CONFIG || {};
  const ENDPOINT = CONFIG.endpoint;

  const MAX_FILES = 3;
  const MAX_FILE_SIZE = 10 * 1024 * 1024;
  const MAX_TOTAL_TEXT = 180000;

  let selectedFiles = [];
  let busy = false;
  let recognition = null;

  const $ = (id) => document.getElementById(id);

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);
  }

  function formatReply(text) {
    return escapeHTML(text)
      .replace(/\*\*(.*?)\*\*/gs, "<strong>$1</strong>")
      .replace(/(^|\n)•\s/g, "$1<span class='um-bullet'>•</span> ")
      .replace(/\n/g, "<br>");
  }

  function addMessage(text, sender, attachmentNames = []) {
    const messages = $("munaf-chat-messages");
    if (!messages) return;

    const bubble = document.createElement("div");
    bubble.className = "munaf-chat-message " + sender;

    if (sender === "bot") {
      bubble.innerHTML = formatReply(text);
    } else {
      bubble.textContent = text;
    }

    if (attachmentNames.length) {
      const files = document.createElement("div");
      files.className = "um-attachment-label";
      files.textContent = "📎 " + attachmentNames.join(", ");
      bubble.appendChild(files);
    }

    messages.appendChild(bubble);
    messages.scrollTop = messages.scrollHeight;
  }

  function setStatus(message) {
    const status = $("um-upload-status");
    if (status) status.textContent = message || "";
  }

  function setBusy(value) {
    busy = value;
    const send = $("munaf-chat-send");
    if (send) send.disabled = value;
  }

  function renderAttachments() {
    const list = $("um-attachment-list");
    if (!list) return;

    list.innerHTML = "";

    selectedFiles.forEach((file, index) => {
      const item = document.createElement("div");
      item.className = "um-attachment-item";

      const name = document.createElement("span");
      name.textContent = file.name;

      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "×";
      remove.title = "Remove attachment";
      remove.addEventListener("click", () => {
        selectedFiles.splice(index, 1);
        renderAttachments();
      });

      item.append(name, remove);
      list.appendChild(item);
    });
  }

  function addFiles(fileList) {
    const incoming = Array.from(fileList || []);

    for (const file of incoming) {
      if (selectedFiles.length >= MAX_FILES) {
        setStatus("Maximum 3 attachments at a time.");
        break;
      }

      if (file.size > MAX_FILE_SIZE) {
        setStatus(file.name + " exceeds the 10 MB file limit.");
        continue;
      }

      if (!isSupported(file)) {
        setStatus("Unsupported file: " + file.name);
        continue;
      }

      selectedFiles.push(file);
    }

    renderAttachments();
  }

  function isSupported(file) {
    const name = file.name.toLowerCase();
    const allowed = [
      ".pdf", ".docx", ".txt", ".csv",
      ".xlsx", ".png", ".jpg", ".jpeg",
      ".webp", ".gif"
    ];

    return allowed.some(ext => name.endsWith(ext));
  }

  function readAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("Could not read " + file.name));
      reader.readAsDataURL(file);
    });
  }

  function readAsArrayBuffer(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("Could not read " + file.name));
      reader.readAsArrayBuffer(file);
    });
  }

  async function extractText(file) {
    const name = file.name.toLowerCase();

    if (name.endsWith(".txt") || name.endsWith(".csv")) {
      return await file.text();
    }

    if (name.endsWith(".pdf")) {
      if (!window.pdfjsLib) {
        throw new Error("PDF reader is unavailable. Please reload the page.");
      }

      const buffer = await readAsArrayBuffer(file);
      const pdf = await window.pdfjsLib.getDocument({
        data: new Uint8Array(buffer)
      }).promise;

      let result = "";

      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        const page = await pdf.getPage(pageNumber);
        const content = await page.getTextContent();
        result += "\n" + content.items.map(item => item.str).join(" ");
      }

      return result;
    }

    if (name.endsWith(".docx")) {
      if (!window.mammoth) {
        throw new Error("DOCX reader is unavailable. Please reload the page.");
      }

      const buffer = await readAsArrayBuffer(file);
      const result = await window.mammoth.extractRawText({
        arrayBuffer: buffer
      });

      return result.value;
    }

    if (name.endsWith(".xlsx")) {
      if (!window.XLSX) {
        throw new Error("Excel reader is unavailable. Please reload the page.");
      }

      const buffer = await readAsArrayBuffer(file);
      const workbook = window.XLSX.read(buffer, { type: "array" });

      let result = "";

      workbook.SheetNames.forEach(sheetName => {
        const sheet = workbook.Sheets[sheetName];
        result += "\nSHEET: " + sheetName + "\n";
        result += window.XLSX.utils.sheet_to_csv(sheet);
      });

      return result;
    }

    return null;
  }

  async function prepareAttachments() {
    const attachments = [];
    let totalText = 0;

    for (const file of selectedFiles) {
      const name = file.name.toLowerCase();

      if (name.match(/\.(png|jpg|jpeg|webp|gif)$/)) {
        const dataUrl = await readAsDataURL(file);

        attachments.push({
          name: file.name,
          dataUrl
        });

      } else {
        const extracted = await extractText(file);

        if (!extracted || !extracted.trim()) {
          throw new Error(
            file.name + " contains no extractable text. Scanned PDFs require OCR."
          );
        }

        totalText += extracted.length;

        if (totalText > MAX_TOTAL_TEXT) {
          throw new Error(
            "The combined extracted text exceeds 180,000 characters. Please split the documents."
          );
        }

        attachments.push({
          name: file.name,
          text: extracted
        });
      }
    }

    return attachments;
  }

  async function sendMessage() {
    if (busy) return;

    const input = $("munaf-chat-input");
    const message = input ? input.value.trim() : "";

    if (!message && !selectedFiles.length) return;

    if (!ENDPOINT || ENDPOINT.includes("YOUR-CLOUDFLARE")) {
      addMessage("The chatbot endpoint is not configured.", "bot");
      return;
    }

    const files = [...selectedFiles];

    addMessage(
      message || "Please analyse my attachment.",
      "user",
      files.map(file => file.name)
    );

    if (input) input.value = "";

    selectedFiles = [];
    renderAttachments();

    setBusy(true);
    setStatus("Preparing attachments...");

    try {
      const attachments = await prepareFiles(files);

      setStatus("DOOM is analysing your request...");

      const response = await fetch(ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          message,
          attachments
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.reply || "Request failed.");
      }

      addMessage(data.reply || "No response received.", "bot");

    } catch (error) {
      addMessage(error.message || "Something went wrong.", "bot");
    } finally {
      setBusy(false);
      setStatus("");
    }
  }

  async function prepareFiles(files) {
    const previous = selectedFiles;
    selectedFiles = files;

    try {
      return await prepareAttachments();
    } finally {
      selectedFiles = previous;
    }
  }

  function setupMicrophone() {
    const button = $("um-mic-button");
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!button) return;

    if (!SpeechRecognition) {
      button.title = "Speech recognition is not supported in this browser.";
      button.disabled = true;
      return;
    }

    recognition = new SpeechRecognition();
    recognition.lang = "en-IN";
    recognition.interimResults = true;
    recognition.continuous = false;

    recognition.onresult = event => {
      let transcript = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }

      const input = $("munaf-chat-input");
      if (input) input.value = transcript;
    };

    recognition.onend = () => {
      button.classList.remove("is-recording");
      button.title = "Use microphone";
    };

    recognition.onerror = () => {
      button.classList.remove("is-recording");
      setStatus("Microphone error. Check browser permissions.");
    };

    button.addEventListener("click", () => {
      try {
        if (button.classList.contains("is-recording")) {
          recognition.stop();
        } else {
          recognition.start();
          button.classList.add("is-recording");
          button.title = "Listening...";
        }
      } catch (_) {
        setStatus("Could not start the microphone.");
      }
    });
  }

  function setupPaste() {
    const input = $("munaf-chat-input");

    document.addEventListener("paste", event => {
      const items = Array.from(event.clipboardData?.items || []);

      const images = items
        .filter(item => item.type.startsWith("image/"))
        .map(item => item.getAsFile())
        .filter(Boolean);

      if (images.length) {
        addFiles(images.map((file, index) => {
          const extension = file.type.split("/")[1] || "png";
          return new File(
            [file],
            "pasted-screenshot-" + Date.now() + "-" + index + "." + extension,
            { type: file.type }
          );
        }));

        event.preventDefault();
      }
    });

    if (input) {
      input.addEventListener("paste", () => {
        setTimeout(() => {
          input.scrollTop = input.scrollHeight;
        }, 0);
      });
    }
  }

  function createInterface() {
    if ($("munaf-chat-panel")) return;

    const style = document.createElement("style");
    style.textContent = `
      #munaf-chat-panel .um-tools {
        display:flex;
        align-items:center;
        gap:7px;
      }
      #munaf-chat-panel .um-tool-button {
        width:40px;
        height:42px;
        border:1px solid #494044;
        border-radius:9px;
        background:#222124;
        color:#f3ece2;
        cursor:pointer;
        font-size:18px;
      }
      #munaf-chat-panel .um-tool-button:hover {
        border-color:#f0444f;
        color:#ff777f;
      }
      #munaf-chat-panel .um-tool-button.is-recording {
        background:#f0444f;
        color:#09090b;
      }
      #munaf-chat-panel .um-attachment-list {
        display:flex;
        flex-wrap:wrap;
        gap:6px;
        padding:0 12px 8px;
      }
      #munaf-chat-panel .um-attachment-item {
        display:flex;
        align-items:center;
        gap:8px;
        border:1px solid #554044;
        border-radius:8px;
        padding:5px 8px;
        font-size:11px;
        color:#f3ece2;
      }
      #munaf-chat-panel .um-attachment-item button {
        border:0;
        background:transparent;
        color:#ff777f;
        font-size:18px;
        cursor:pointer;
      }
      #munaf-chat-panel .um-upload-status {
        padding:0 12px 7px;
        color:#ff999e;
        font-size:11px;
      }
      #munaf-chat-panel .um-bullet {
        color:#ff6b75;
        font-weight:800;
      }
      #munaf-chat-panel .um-attachment-label {
        margin-top:7px;
        font-size:10px;
        opacity:.8;
      }
    `;
    document.head.appendChild(style);

    // DOOM launcher with message icon
    const launcher = document.createElement("button");
    launcher.id = "munaf-chat-launcher";
    launcher.type = "button";
    launcher.setAttribute("aria-label", "Open DOOM AI Assistant");
   launcher.innerHTML = `
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="34"
    height="34"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#111111"
    stroke-width="2.2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l1.8-3.6A8.5 8.5 0 1 1 21 11.5Z"/>
    <path d="M8 10h8"/>
    <path d="M8 14h5"/>
  </svg>
`;
    // DOOM chatbot panel
    const panel = document.createElement("section");
    panel.id = "munaf-chat-panel";
    panel.setAttribute("aria-label", "DOOM AI Assistant");

    panel.innerHTML = `
      <div class="munaf-chat-head">
        <div class="munaf-chat-mark">M</div>
        <div class="munaf-chat-headcopy">
          <div class="munaf-chat-title">DOOM — AI Assistant</div>
          <div class="munaf-chat-status">Here to help</div>
        </div>
        <button class="munaf-chat-close" id="munaf-chat-close" type="button">×</button>
      </div>

      <div class="munaf-chat-messages" id="munaf-chat-messages">
        <div class="munaf-chat-message bot">
          Hey! 👋 I am DOOM 🦹, Munaf's AI Assistant.
        </div>
      </div>

      <div class="um-upload-status" id="um-upload-status"></div>
      <div class="um-attachment-list" id="um-attachment-list"></div>

      <div class="munaf-chat-quick">
        <button type="button" data-prompt="Tell me about Munaf's projects.">Projects</button>
        <button type="button" data-prompt="What services does Munaf offer?">Services</button>
        <button type="button" data-prompt="How can I contact Munaf?">Contact</button>
      </div>

      <div class="munaf-chat-compose">
        <div class="um-tools">
          <button class="um-tool-button" id="um-file-button" type="button" title="Attach files">📎</button>
          <button class="um-tool-button" id="um-mic-button" type="button" title="Use microphone">🎙</button>
        </div>
        <input id="munaf-chat-input" type="text" placeholder="Ask me anything..." autocomplete="off">
        <button class="munaf-chat-send" id="munaf-chat-send" type="button">➤</button>
        <input id="um-file-input" type="file" hidden multiple
          accept=".pdf,.docx,.txt,.csv,.xlsx,.png,.jpg,.jpeg,.webp,.gif">
      </div>

      <div class="munaf-chat-foot">DOOM AI ASSISTANT · MUNAF MALIK</div>
    `;

    document.body.append(launcher, panel);

    launcher.addEventListener("click", () => {
      panel.classList.toggle("is-open");
    });

    $("munaf-chat-close").addEventListener("click", () => {
      panel.classList.remove("is-open");
    });

    $("munaf-chat-send").addEventListener("click", sendMessage);

    $("munaf-chat-input").addEventListener("keydown", event => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
      }
    });

    $("um-file-button").addEventListener("click", () => {
      $("um-file-input").click();
    });

    $("um-file-input").addEventListener("change", event => {
      addFiles(event.target.files);
      event.target.value = "";
    });

    panel.querySelectorAll("[data-prompt]").forEach(button => {
      button.addEventListener("click", () => {
        $("munaf-chat-input").value = button.dataset.prompt;
        sendMessage();
      });
    });

    setupMicrophone();
    setupPaste();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", createInterface);
  } else {
    createInterface();
  }

})();
