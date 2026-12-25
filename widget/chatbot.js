
(() => {
  "use strict";

  const config = window.MUNAF_CHATBOT_CONFIG || {};
  const endpoint = config.endpoint || "";
  const MAX_FILE_SIZE = (Number(config.maxFileSizeMB) || 5) * 1024 * 1024;
  const MAX_FILES = Number(config.maxFiles) || 3;

  const ALLOWED = new Set([
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "text/plain",
    "text/csv",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "image/png",
    "image/jpeg",
    "image/webp",
    "image/gif"
  ]);

  if (document.getElementById("munaf-chat-panel")) return;

  const launcher = document.createElement("button");
  launcher.id = "munaf-chat-launcher";
  launcher.type = "button";
  launcher.setAttribute("aria-label", "Open chat with UM");
  launcher.setAttribute("aria-expanded", "false");

  launcher.innerHTML = `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20.5 11.5a8.5 8.5 0 0 1-8.5 8.5
      8.8 8.8 0 0 1-4-.95L3 20l1.05-4.4
      A8.5 8.5 0 1 1 20.5 11.5Z"/>
      <path d="M8 10h8M8 13.5h5"/>
    </svg>`;

  const panel = document.createElement("section");
  panel.id = "munaf-chat-panel";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Chat with UM");
  panel.setAttribute("aria-modal", "false");

  panel.innerHTML = `
    <header class="munaf-chat-head">
      <div class="munaf-chat-mark">M</div>

      <div class="munaf-chat-headcopy">
        <div class="munaf-chat-title"></div>
        <div class="munaf-chat-status">Here to help</div>
      </div>

      <button class="munaf-chat-close"
        type="button"
        aria-label="Close chat">×</button>
    </header>

    <div class="munaf-chat-messages" aria-live="polite">
      <div class="munaf-chat-message bot">
        Hey! 👋 I'm UM, Munaf's AI assistant.

        Ask me about his projects, services, skills,
        research or collaboration opportunities.

        You can also upload documents, share screenshots
        or speak to me using the microphone.
      </div>
    </div>

    <div class="munaf-chat-typing" hidden>
      UM is thinking…
    </div>

    <div class="munaf-chat-error" role="status" hidden></div>

    <div class="munaf-chat-quick">
      <button type="button"
        data-prompt="Tell me about Munaf's projects">
        Projects
      </button>

      <button type="button"
        data-prompt="What services does Munaf offer?">
        Services
      </button>

      <button type="button"
        data-prompt="How can I contact Munaf?">
        Contact
      </button>
    </div>

    <div class="munaf-chat-attachments" aria-live="polite"></div>

    <form class="munaf-chat-compose">

      <input
        class="munaf-chat-text"
        aria-label="Your message"
        maxlength="4000"
        autocomplete="off"
        placeholder="Ask me anything…">

      <input
        class="munaf-chat-file-input"
        type="file"
        hidden
        multiple
        accept=".pdf,.docx,.txt,.csv,.xls,.xlsx,.png,.jpg,.jpeg,.webp,.gif">

      <button
        class="munaf-chat-tool munaf-chat-attach"
        type="button"
        aria-label="Attach files"
        title="Attach files">

        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m8.5 12.5 6.8-6.8
          a3.2 3.2 0 0 1 4.5 4.5
          l-8.9 8.9a5 5 0 0 1-7.1-7.1
          l8.7-8.7"/>
        </svg>
      </button>

      <button
        class="munaf-chat-tool munaf-chat-mic"
        type="button"
        aria-label="Start voice input"
        title="Speak to UM">

        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="9" y="2.5" width="6" height="12" rx="3"/>
          <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0
          M12 18v3.5M8.5 21.5h7"/>
        </svg>
      </button>

      <button
        class="munaf-chat-send"
        type="submit"
        aria-label="Send message">➤</button>

    </form>

    <div class="munaf-chat-foot">
      AI ASSISTANT · MUNAF MALIK
    </div>
  `;

  const styles = `
    #munaf-chat-launcher {
      position:fixed;
      right:26px;
      bottom:24px;
      z-index:99998;
      width:62px;
      height:62px;
      border:1px solid #f0444f;
      border-radius:50%;
      background:#f0444f;
      color:#09090b;
      display:grid;
      place-items:center;
      cursor:pointer;
      box-shadow:0 12px 36px #0008,
      0 0 0 5px #f0444f20;
      transition:transform .2s,box-shadow .2s;
    }

    #munaf-chat-launcher:hover {
      transform:translateY(-3px);
      box-shadow:0 14px 40px #0009,
      0 0 0 7px #f0444f24;
    }

    #munaf-chat-launcher svg {
      width:30px;
      height:30px;
      fill:none;
      stroke:currentColor;
      stroke-width:1.8;
      stroke-linecap:round;
      stroke-linejoin:round;
    }

    #munaf-chat-panel {
      position:fixed;
      right:26px;
      bottom:100px;
      z-index:99999;
      width:min(410px,calc(100vw - 28px));
      height:min(620px,calc(100dvh - 125px));
      min-height:390px;
      display:none;
      flex-direction:column;
      overflow:hidden;
      background:#101114;
      color:#f3ece2;
      border:1px solid #3a3032;
      border-radius:15px;
      box-shadow:0 24px 80px #000b;
      font-family:Inter,Arial,sans-serif;
    }

    #munaf-chat-panel.is-open {
      display:flex;
      animation:munaf-chat-in .18s ease-out;
    }

    @keyframes munaf-chat-in {
      from {opacity:0;transform:translateY(9px)}
      to {opacity:1;transform:translateY(0)}
    }

    .munaf-chat-head {
      display:flex;
      align-items:center;
      gap:11px;
      padding:15px;
      background:#171719;
      border-bottom:1px solid #302b2c;
    }

    .munaf-chat-mark {
      width:39px;
      height:39px;
      border-radius:50%;
      display:grid;
      place-items:center;
      background:#f0444f;
      color:#08090b;
      font-size:18px;
      font-weight:800;
    }

    .munaf-chat-headcopy {
      flex:1;
      min-width:0;
    }

    .munaf-chat-title {
      font-size:14px;
      font-weight:750;
    }

    .munaf-chat-status {
      font-size:11px;
      color:#a7a3a0;
      margin-top:4px;
    }

    .munaf-chat-status:before {
      content:"";
      display:inline-block;
      width:6px;
      height:6px;
      margin-right:6px;
      border-radius:50%;
      background:#65c98b;
    }

    .munaf-chat-close {
      border:0;
      background:transparent;
      color:#c8c2bd;
      font-size:23px;
      cursor:pointer;
      padding:2px 5px;
    }

    .munaf-chat-messages {
      flex:1;
      min-height:0;
      overflow-y:auto;
      padding:17px 14px;
      display:flex;
      flex-direction:column;
      gap:11px;
      scroll-behavior:smooth;
    }

    .munaf-chat-message {
      max-width:90%;
      padding:11px 13px;
      border-radius:11px;
      font-size:13px;
      line-height:1.6;
      white-space:pre-wrap;
      overflow-wrap:anywhere;
    }

    .munaf-chat-message.bot {
      align-self:flex-start;
      background:#242326;
      border:1px solid #343034;
      color:#f3ece2;
      border-bottom-left-radius:3px;
    }

    .munaf-chat-message.user {
      align-self:flex-end;
      background:#f0444f;
      color:#09090b;
      border-bottom-right-radius:3px;
    }

    .munaf-file-note {
      display:block;
      margin-top:7px;
      font-size:11px;
      opacity:.8;
    }

    .munaf-chat-quick {
      display:flex;
      gap:7px;
      flex-wrap:wrap;
      padding:0 14px 10px;
    }

    .munaf-chat-quick button {
      border:1px solid #554044;
      border-radius:20px;
      background:transparent;
      color:#f3ece2;
      padding:7px 10px;
      font-size:11px;
      cursor:pointer;
    }

    .munaf-chat-quick button:hover {
      border-color:#f0444f;
      color:#ff777f;
    }

    .munaf-chat-attachments {
      display:flex;
      gap:7px;
      flex-wrap:wrap;
      padding:0 12px 9px;
    }

    .munaf-chat-file-chip {
      display:flex;
      align-items:center;
      gap:7px;
      max-width:100%;
      border:1px solid #554044;
      border-radius:9px;
      background:#211d20;
      padding:6px 8px;
      color:#f3ece2;
      font-size:11px;
    }

    .munaf-chat-file-chip span {
      overflow:hidden;
      text-overflow:ellipsis;
      white-space:nowrap;
      max-width:210px;
    }

    .munaf-chat-file-chip button {
      border:0;
      background:transparent;
      color:#ff858b;
      font-size:16px;
      cursor:pointer;
      padding:0 2px;
    }

    .munaf-chat-compose {
      display:flex;
      align-items:center;
      gap:7px;
      padding:10px;
      border-top:1px solid #302b2c;
      background:#171719;
    }

    .munaf-chat-compose input.munaf-chat-text {
      flex:1;
      min-width:0;
      width:100px;
      border:1px solid #3c383a;
      border-radius:7px;
      background:#0d0e10;
      color:#f3ece2;
      padding:12px;
      font:13px Inter,Arial,sans-serif;
    }

    .munaf-chat-compose input::placeholder {
      color:#8d8887;
    }

    .munaf-chat-tool {
      width:37px;
      height:40px;
      flex:0 0 37px;
      border:1px solid #4b3b3f;
      border-radius:8px;
      background:#211d20;
      color:#f3ece2;
      display:grid;
      place-items:center;
      cursor:pointer;
    }

    .munaf-chat-tool svg {
      width:19px;
      height:19px;
      fill:none;
      stroke:currentColor;
      stroke-width:1.8;
      stroke-linecap:round;
      stroke-linejoin:round;
    }

    .munaf-chat-tool:hover,
    .munaf-chat-tool.is-listening {
      border-color:#f0444f;
      color:#ff777f;
      background:#351e22;
    }

    .munaf-chat-mic.is-listening {
      animation:munaf-mic-pulse 1s infinite;
    }

    @keyframes munaf-mic-pulse {
      50% {box-shadow:0 0 0 4px #f0444f30}
    }

    .munaf-chat-send {
      width:42px;
      height:42px;
      flex:0 0 42px;
      border:0;
      border-radius:7px;
      background:#f0444f;
      color:#09090b;
      font-size:17px;
      font-weight:800;
      cursor:pointer;
    }

    .munaf-chat-send:disabled {
      opacity:.5;
      cursor:wait;
    }

    .munaf-chat-foot {
      padding:0 12px 10px;
      background:#171719;
      text-align:center;
      color:#777;
      font-size:9px;
      letter-spacing:.3px;
    }

    .munaf-chat-typing,
    .munaf-chat-error {
      font-size:11px;
      padding:0 14px 8px;
    }

    .munaf-chat-typing {color:#aaa}
    .munaf-chat-error {color:#ff8d93}

    @media(max-width:520px) {
      #munaf-chat-launcher {
        right:16px;
        bottom:16px;
        width:56px;
        height:56px;
      }

      #munaf-chat-panel {
        right:10px;
        bottom:82px;
        width:calc(100vw - 20px);
        height:min(620px,calc(100dvh - 100px));
        min-height:350px;
      }

      .munaf-chat-compose {
        gap:5px;
        padding:8px;
      }

      .munaf-chat-tool {
        width:34px;
        flex-basis:34px;
      }
    }

    @media(prefers-reduced-motion:reduce) {
      #munaf-chat-panel.is-open,
      #munaf-chat-launcher,
      .munaf-chat-mic.is-listening {
        animation:none;
        transition:none;
      }
    }
  `;

  document.head.insertAdjacentHTML(
    "beforeend",
    `<style>${styles}</style>`
  );

  document.body.append(launcher, panel);

  const messages = panel.querySelector(".munaf-chat-messages");
  const form = panel.querySelector(".munaf-chat-compose");
  const input = panel.querySelector(".munaf-chat-text");
  const send = panel.querySelector(".munaf-chat-send");
  const typing = panel.querySelector(".munaf-chat-typing");
  const error = panel.querySelector(".munaf-chat-error");
  const fileInput = panel.querySelector(".munaf-chat-file-input");
  const attachButton = panel.querySelector(".munaf-chat-attach");
  const micButton = panel.querySelector(".munaf-chat-mic");
  const attachmentArea = panel.querySelector(".munaf-chat-attachments");

  panel.querySelector(".munaf-chat-title").textContent =
    config.assistantName || "UM — AI Assistant";

  let selectedFiles = [];
  let recognition = null;
  let listening = false;

  function addMessage(text, role, files = []) {
    const el = document.createElement("div");
    el.className = "munaf-chat-message " + role;
    el.textContent = text;

    if (files.length) {
      const note = document.createElement("span");
      note.className = "munaf-file-note";
      note.textContent = "Attached: " + files.join(", ");
      el.appendChild(note);
    }

    messages.append(el);
    messages.scrollTop = messages.scrollHeight;
  }

  function showError(text) {
    error.textContent = text;
    error.hidden = false;
  }

  function toggle(open) {
    panel.classList.toggle("is-open", open);
    launcher.setAttribute("aria-expanded", String(open));
    launcher.setAttribute(
      "aria-label",
      open ? "Close chat" : "Open chat with UM"
    );

    if (open) input.focus();
    else stopListening();
  }

  function renderFiles() {
    attachmentArea.replaceChildren();

    selectedFiles.forEach((file, index) => {
      const chip = document.createElement("div");
      chip.className = "munaf-chat-file-chip";

      const name = document.createElement("span");
      name.textContent = file.name;
      name.title = file.name;

      const remove = document.createElement("button");
      remove.type = "button";
      remove.setAttribute("aria-label", "Remove " + file.name);
      remove.textContent = "×";

      remove.addEventListener("click", () => {
        selectedFiles.splice(index, 1);
        renderFiles();
      });

      chip.append(name, remove);
      attachmentArea.append(chip);
    });
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const existing = document.querySelector(
        'script[data-um-lib="' + src + '"]'
      );

      if (existing) {
        if (existing.dataset.loaded === "true") {
          return resolve();
        }

        existing.addEventListener("load", resolve, { once: true });
        existing.addEventListener("error", reject, { once: true });
        return;
      }

      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.dataset.umLib = src;

      script.onload = () => {
        script.dataset.loaded = "true";
        resolve();
      };

      script.onerror = () => {
        reject(new Error(
          "Could not load a document reader. Check your internet connection."
        ));
      };

      document.head.append(script);
    });
  }

  async function extractFile(file) {
    const lower = file.name.toLowerCase();

    if (file.type.startsWith("image/")) {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(
          new Error("Could not read image " + file.name)
        );

        reader.readAsDataURL(file);
      });

      return {
        name: file.name,
        type: file.type,
        dataUrl
      };
    }

    if (
      lower.endsWith(".txt") ||
      lower.endsWith(".csv") ||
      file.type === "text/plain" ||
      file.type === "text/csv"
    ) {
      return {
        name: file.name,
        type: file.type || "text/plain",
        text: await file.text()
      };
    }

    if (lower.endsWith(".pdf") || file.type === "application/pdf") {
      await loadScript(
        "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"
      );

      if (!window.pdfjsLib) {
        throw new Error("PDF reader did not initialise.");
      }

      window.pdfjsLib.GlobalWorkerOptions.workerSrc =
        "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

      const bytes = new Uint8Array(await file.arrayBuffer());

      const pdf = await window.pdfjsLib.getDocument({
        data: bytes
      }).promise;

      const pages = [];

      for (let pageNo = 1; pageNo <= pdf.numPages; pageNo++) {
        const page = await pdf.getPage(pageNo);
        const content = await page.getTextContent();

        pages.push(
          content.items.map(item => item.str).join(" ")
        );
      }

      return {
        name: file.name,
        type: "application/pdf",
        text: pages.join("\n")
      };
    }

    if (lower.endsWith(".docx")) {
      await loadScript(
        "https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.8.0/mammoth.browser.min.js"
      );

      if (!window.mammoth) {
        throw new Error("DOCX reader did not initialise.");
      }

      const result = await window.mammoth.extractRawText({
        arrayBuffer: await file.arrayBuffer()
      });

      return {
        name: file.name,
        type: file.type,
        text: result.value
      };
    }

    if (lower.endsWith(".xlsx") || lower.endsWith(".xls")) {
      await loadScript(
        "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"
      );

      if (!window.XLSX) {
        throw new Error("Spreadsheet reader did not initialise.");
      }

      const workbook = window.XLSX.read(
        await file.arrayBuffer(),
        { type: "array" }
      );

      const sheets = workbook.SheetNames.map(sheetName => {
        const csv = window.XLSX.utils.sheet_to_csv(
          workbook.Sheets[sheetName]
        );

        return "Sheet: " + sheetName + "\n" + csv;
      });

      return {
        name: file.name,
        type: file.type,
        text: sheets.join("\n\n")
      };
    }

    throw new Error("Unsupported file type: " + file.name);
  }

  attachButton.addEventListener("click", () => {
    fileInput.click();
  });

  function addSelectedFiles(incomingFiles) {
    for (const file of incomingFiles) {
      if (!file) continue;

      if (selectedFiles.length >= MAX_FILES) {
        showError("You can attach up to " + MAX_FILES + " files at a time.");
        break;
      }

      const supportedByName =
        /\.(pdf|docx|txt|csv|xls|xlsx|png|jpe?g|webp|gif)$/i.test(
          file.name || ""
        );

      if (!ALLOWED.has(file.type) && !supportedByName) {
        showError("That file type is not supported: " + file.name);
        continue;
      }

      if (file.size > MAX_FILE_SIZE) {
        showError(
          file.name + " is larger than " +
          (MAX_FILE_SIZE / 1024 / 1024) + " MB."
        );
        continue;
      }

      const duplicate = selectedFiles.some(existing =>
        existing.name === file.name &&
        existing.size === file.size &&
        existing.lastModified === file.lastModified
      );

      if (!duplicate) selectedFiles.push(file);
    }

    renderFiles();
  }

  fileInput.addEventListener("change", () => {
    addSelectedFiles(Array.from(fileInput.files || []));
    fileInput.value = "";
  });

  // Ctrl+V screenshot/image paste support.
  // The chat panel must be open and focused.

  panel.addEventListener("paste", event => {
    const clipboardItems = Array.from(
      event.clipboardData?.items || []
    );

    const pastedImages = clipboardItems
      .filter(item =>
        item.kind === "file" &&
        item.type.startsWith("image/")
      )
      .map(item => item.getAsFile())
      .filter(Boolean);

    if (!pastedImages.length) return;

    event.preventDefault();

    const timestamp = new Date()
      .toISOString()
      .replace(/[:.]/g, "-");

    const namedImages = pastedImages.map((file, index) => {
      const extension = (
        file.type.split("/")[1] || "png"
      ).replace("jpeg", "jpg");

      return new File(
        [file],
        `pasted-screenshot-${timestamp}-${index + 1}.${extension}`,
        {
          type: file.type,
          lastModified: Date.now()
        }
      );
    });

    addSelectedFiles(namedImages);
    error.hidden = true;
  });

  function stopListening() {
    if (recognition && listening) {
      recognition.stop();
    }

    listening = false;
    micButton.classList.remove("is-listening");
    micButton.setAttribute("aria-label", "Start voice input");
    micButton.title = "Speak to UM";
  }

  micButton.addEventListener("click", () => {
    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      showError(
        "Voice input is not supported in this browser. Please use the latest Chrome or Edge."
      );
      return;
    }

    if (listening) {
      stopListening();
      return;
    }

    recognition = new SpeechRecognition();
    recognition.lang =
      document.documentElement.lang ||
      navigator.language ||
      "en-IN";

    recognition.interimResults = true;
    recognition.continuous = false;

    let finalTranscript = "";

    recognition.onstart = () => {
      listening = true;
      micButton.classList.add("is-listening");
      micButton.setAttribute("aria-label", "Stop voice input");
      micButton.title = "Listening… click to stop";
      error.hidden = true;
    };

    recognition.onresult = event => {
      let interim = "";

      for (
        let i = event.resultIndex;
        i < event.results.length;
        i++
      ) {
        const transcript = event.results[i][0].transcript;

        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interim += transcript;
        }
      }

      input.value = (finalTranscript + interim).trim();
    };

    recognition.onerror = event => {
      showError(
        event.error === "not-allowed"
          ? "Microphone permission was denied. Allow microphone access in your browser."
          : "Voice input error: " + event.error
      );

      stopListening();
    };

    recognition.onend = () => {
      listening = false;
      micButton.classList.remove("is-listening");
      micButton.setAttribute("aria-label", "Start voice input");
      micButton.title = "Speak to UM";
      input.focus();
    };

    try {
      recognition.start();
    } catch (_) {
      showError("Could not start the microphone. Please try again.");
      stopListening();
    }
  });

  async function submitMessage(event) {
    if (event) event.preventDefault();

    const message = input.value.trim();

    if (
      (!message && selectedFiles.length === 0) ||
      send.disabled
    ) {
      return;
    }

    stopListening();

    send.disabled = true;
    attachButton.disabled = true;
    micButton.disabled = true;
    typing.hidden = false;
    error.hidden = true;

    const filesToSend = selectedFiles.slice();

    const visibleText =
      message || "Please analyse the attached file(s).";

    addMessage(
      visibleText,
      "user",
      filesToSend.map(file => file.name)
    );

    input.value = "";
    selectedFiles = [];
    renderFiles();

    try {
      if (
        !endpoint ||
        endpoint.includes("YOUR-CLOUDFLARE-SUBDOMAIN")
      ) {
        throw new Error(
          "Chatbot endpoint is not configured in chatbot-config.js."
        );
      }

      const attachments = [];

      for (const file of filesToSend) {
        attachments.push(await extractFile(file));
      }

      const totalTextLength = attachments.reduce(
        (sum, item) => sum + (item.text || "").length,
        0
      );

      if (totalTextLength > 60000) {
        throw new Error(
          "The extracted document text is too large. Please attach fewer or shorter files."
        );
      }

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          message: visibleText,
          attachments
        })
      });

      let data = {};

      try {
        data = await response.json();
      } catch (_) {}

      if (!response.ok) {
        throw new Error(
          data.reply || "Request failed (" + response.status + ")."
        );
      }

      addMessage(
        data.reply || "Sorry, I could not generate a response.",
        "bot"
      );

    } catch (err) {
      showError(
        err.message || "Unable to connect. Please try again."
      );

    } finally {
      typing.hidden = true;
      send.disabled = false;
      attachButton.disabled = false;
      micButton.disabled = false;
      input.focus();
      messages.scrollTop = messages.scrollHeight;
    }
  }

  form.addEventListener("submit", submitMessage);

  launcher.addEventListener("click", () => {
    toggle(!panel.classList.contains("is-open"));
  });

  panel.querySelector(".munaf-chat-close")
    .addEventListener("click", () => toggle(false));

  panel.querySelectorAll("[data-prompt]").forEach(button => {
    button.addEventListener("click", () => {
      input.value = button.dataset.prompt;
      form.requestSubmit();
    });
  });

})();
