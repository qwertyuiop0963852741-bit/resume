// ============================================================================
// 1. BACKEND CONFIGURATION
// Paste your deployed Google Apps Script Web App URL (/exec) below before
// pushing to GitHub Pages, or test it live via the gear icon in the chat widget.
// ============================================================================
const GAS_WEB_APP_URL = "YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL";

// ============================================================================
// 2. SIMULATED PROFILE DATA (Used for Demo Mode & easy customization)
// Update this and Code.gs's SYSTEM_PROMPT when replacing with your real info.
// ============================================================================
const PROFILE_KNOWLEDGE = {
  name: "Alex Chen",
  title: "Digital Product & Business Communication Specialist",
  location: "Taipei, Taiwan (open to remote & hybrid opportunities)",
  languages: "Mandarin Chinese (Native) and English (Fluent / Business-ready)",
  education: "B.B.A. in International Business & Information Management at National Metropolitan University (2022–2026)",
  experience: [
    "Digital Product & AI Workflow Consultant at NovaFlow Digital Studio (2025–Present): Built GitHub Pages sites + Google Apps Script backends that cut manual inquiry handling time by 40%.",
    "International Marketing & Product Intern at Pacific Bridge SaaS (2024–2025): Wrote English onboarding guides and interviewed 25+ international trial users.",
  ],
  projects: [
    "Portfolio AI Concierge (2026): Static GitHub Pages front end connected to Google Apps Script + OpenRouter (Claude Haiku) with multi-turn reasoning.",
    "Cross-Border Brand Playbook (2025): English pitch deck, FAQ base, and outreach templates for a Taiwanese specialty tea brand entering Singapore and Japan.",
    "Client Inquiry Triage Sheet (2024): Automated inquiry routing in Google Sheets + Apps Script with bilingual reply drafts.",
  ],
  skills: [
    "Business English communication, pitches, proposals, and cross-border stakeholder alignment",
    "Responsive HTML, CSS, JavaScript, and GitHub Pages deployment",
    "Google Apps Script, Google Sheets automation, and LLM API integrations via OpenRouter",
  ],
  availability: "Open to internships, freelance product/web projects, and cross-border business roles.",
  contact: "Email alex.chen.demo@example.com or reach out via GitHub / LinkedIn.",
};

// ============================================================================
// 3. STATE & DOM ELEMENTS
// ============================================================================
const STORAGE_KEY_GAS_URL = "portfolio_gas_web_app_url";

// Holds multi-turn messages sent to OpenRouter via GAS.
// Assistant messages preserve `reasoning_details` unmodified across turns.
let conversationHistory = [];
let isRequestInFlight = false;

const els = {
  year: document.getElementById("current-year"),
  menuToggle: document.getElementById("menu-toggle"),
  navLinks: document.querySelector(".nav-links"),
  fab: document.getElementById("ai-fab"),
  panel: document.getElementById("ai-panel"),
  closeBtn: document.getElementById("ai-close-btn"),
  resetBtn: document.getElementById("ai-reset-btn"),
  settingsToggle: document.getElementById("ai-settings-toggle"),
  settingsDrawer: document.getElementById("ai-settings-drawer"),
  gasUrlInput: document.getElementById("gas-url-input"),
  gasUrlSave: document.getElementById("gas-url-save"),
  statusBadge: document.getElementById("ai-status-badge"),
  messages: document.getElementById("ai-messages"),
  quickPrompts: document.getElementById("ai-quick-prompts"),
  form: document.getElementById("ai-input-form"),
  input: document.getElementById("ai-input"),
  sendBtn: document.getElementById("ai-send-btn"),
  openChatTriggers: [
    document.getElementById("nav-open-chat"),
    document.getElementById("hero-open-chat"),
    document.getElementById("contact-open-chat"),
  ].filter(Boolean),
};

// ============================================================================
// 4. INITIALIZATION
// ============================================================================
function getActiveGasUrl() {
  const saved = localStorage.getItem(STORAGE_KEY_GAS_URL)?.trim();
  if (saved) return saved;
  if (GAS_WEB_APP_URL && GAS_WEB_APP_URL !== "YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL") {
    return GAS_WEB_APP_URL.trim();
  }
  return "";
}

function updateBackendStatus() {
  const url = getActiveGasUrl();
  if (url) {
    els.statusBadge.textContent = "Connected · Claude Haiku via GAS";
  } else {
    els.statusBadge.textContent = "Demo Mode · Set GAS URL in ⚙";
  }
}

function init() {
  if (els.year) {
    els.year.textContent = String(new Date().getFullYear());
  }

  // Mobile menu toggle
  els.menuToggle?.addEventListener("click", () => {
    const isOpen = els.navLinks.classList.toggle("is-open");
    els.menuToggle.setAttribute("aria-expanded", String(isOpen));
  });

  els.navLinks?.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      els.navLinks.classList.remove("is-open");
      els.menuToggle?.setAttribute("aria-expanded", "false");
    });
  });

  // Chat open/close controls
  els.fab?.addEventListener("click", () => toggleChatPanel());
  els.closeBtn?.addEventListener("click", () => toggleChatPanel(false));
  els.openChatTriggers.forEach((btn) => {
    btn.addEventListener("click", () => toggleChatPanel(true));
  });

  // Reset conversation
  els.resetBtn?.addEventListener("click", resetConversation);

  // Settings drawer for testing GAS URL directly in browser
  els.settingsToggle?.addEventListener("click", () => {
    const hidden = els.settingsDrawer.hidden;
    els.settingsDrawer.hidden = !hidden;
    if (!els.settingsDrawer.hidden) {
      els.gasUrlInput.value = getActiveGasUrl();
      els.gasUrlInput.focus();
    }
  });

  els.gasUrlSave?.addEventListener("click", () => {
    const val = els.gasUrlInput.value.trim();
    if (val) {
      localStorage.setItem(STORAGE_KEY_GAS_URL, val);
    } else {
      localStorage.removeItem(STORAGE_KEY_GAS_URL);
    }
    updateBackendStatus();
    els.settingsDrawer.hidden = true;
    appendMessage(
      "assistant",
      val
        ? "Saved your Google Apps Script URL! Ask a question now to test the live Haiku backend."
        : "Cleared custom URL. Back to Demo Mode.",
      "System"
    );
  });

  // Quick prompt chips
  els.quickPrompts?.querySelectorAll(".quick-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const prompt = chip.getAttribute("data-prompt");
      if (prompt) {
        submitUserQuestion(prompt);
      }
    });
  });

  // Form submit & Enter-to-send
  els.form?.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = els.input.value.trim();
    if (text) {
      submitUserQuestion(text);
    }
  });

  els.input?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      const text = els.input.value.trim();
      if (text) {
        submitUserQuestion(text);
      }
    }
  });

  updateBackendStatus();
  renderWelcomeMessage();
}

function toggleChatPanel(forceState) {
  const shouldOpen =
    typeof forceState === "boolean" ? forceState : els.panel.hidden;
  els.panel.hidden = !shouldOpen;
  els.fab.setAttribute("aria-expanded", String(shouldOpen));
  if (shouldOpen) {
    els.input.focus();
  }
}

function renderWelcomeMessage() {
  els.messages.innerHTML = "";
  appendMessage(
    "assistant",
    "Hi! I’m Alex Chen’s AI customer service assistant. Feel free to ask me about Alex’s background, Business English & product skills, projects, or how to get in touch!"
  );
}

function resetConversation() {
  conversationHistory = [];
  renderWelcomeMessage();
}

// ============================================================================
// 5. CHAT MESSAGING & MULTI-TURN REASONING HANDOFF
// ============================================================================
function appendMessage(role, text, metaLabel = "") {
  const bubble = document.createElement("div");
  bubble.className = `msg msg-${role}`;
  bubble.textContent = text;

  if (metaLabel) {
    const meta = document.createElement("span");
    meta.className = "msg-meta";
    meta.textContent = metaLabel;
    bubble.appendChild(meta);
  }

  els.messages.appendChild(bubble);
  els.messages.scrollTop = els.messages.scrollHeight;
  return bubble;
}

async function submitUserQuestion(text) {
  if (isRequestInFlight) return;

  els.input.value = "";
  appendMessage("user", text);
  conversationHistory.push({ role: "user", content: text });

  const gasUrl = getActiveGasUrl();

  // If the user hasn't connected a Google Apps Script URL yet, reply in Demo Mode
  if (!gasUrl) {
    const demoReply = buildDemoReply(text);
    conversationHistory.push({ role: "assistant", content: demoReply });
    appendMessage(
      "assistant",
      demoReply,
      "Demo Mode · Connect GAS URL in ⚙ for live Haiku AI"
    );
    return;
  }

  isRequestInFlight = true;
  els.sendBtn.disabled = true;
  const typingBubble = appendMessage("assistant", "Thinking...");

  try {
    // Use text/plain to avoid CORS preflight OPTIONS requests on Google Apps Script
    const res = await fetch(gasUrl, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8",
      },
      body: JSON.stringify({
        messages: conversationHistory,
      }),
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status} from Apps Script`);
    }

    const data = await res.json();
    if (data.error) {
      throw new Error(data.error);
    }

    const replyText =
      data.reply || data.assistantMessage?.content || "Sorry, I received an empty response.";

    // Preserve assistantMessage including reasoning_details unmodified for next turn
    const assistantEntry = data.assistantMessage || {
      role: "assistant",
      content: replyText,
    };
    conversationHistory.push(assistantEntry);

    typingBubble.remove();
    appendMessage("assistant", replyText, "Claude Haiku");
  } catch (err) {
    typingBubble.remove();
    appendMessage(
      "assistant",
      `Could not reach the AI backend (${err.message}). Check your Google Apps Script deployment permissions ("Who has access: Anyone") and OpenRouter API key.`,
      "Connection Error"
    );
  } finally {
    isRequestInFlight = false;
    els.sendBtn.disabled = false;
    els.input.focus();
  }
}

// Local keyword-based demo responder when GAS URL is not configured yet
function buildDemoReply(question) {
  const q = question.toLowerCase();

  if (q.includes("project") || q.includes("work") || q.includes("作品") || q.includes("專案")) {
    return `Here are Alex's featured projects:\n• ${PROFILE_KNOWLEDGE.projects.join("\n• ")}`;
  }
  if (q.includes("skill") || q.includes("language") || q.includes("能力") || q.includes("語言") || q.includes("專長")) {
    return `Alex speaks ${PROFILE_KNOWLEDGE.languages}.\nCore skills include:\n• ${PROFILE_KNOWLEDGE.skills.join("\n• ")}`;
  }
  if (q.includes("experience") || q.includes("education") || q.includes("經歷") || q.includes("學歷")) {
    return `Education: ${PROFILE_KNOWLEDGE.education}.\n\nExperience:\n• ${PROFILE_KNOWLEDGE.experience.join("\n• ")}`;
  }
  if (q.includes("contact") || q.includes("email") || q.includes("hire") || q.includes("聯絡") || q.includes("合作")) {
    return `${PROFILE_KNOWLEDGE.availability}\n${PROFILE_KNOWLEDGE.contact}`;
  }

  return `${PROFILE_KNOWLEDGE.name} is a ${PROFILE_KNOWLEDGE.title} based in ${PROFILE_KNOWLEDGE.location}. ${PROFILE_KNOWLEDGE.availability} You can ask me about his projects, skills, experience, or contact details!`;
}

init();
