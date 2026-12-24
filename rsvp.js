(() => {
  const cfg = window.SHADI_CONFIG || {};
  const API_URL = (cfg.APPS_SCRIPT_URL || "").trim();
  const LOCAL_STORAGE_KEY = "shadi_rsvp_local_responses_v1";

  const form = document.getElementById("rsvp-form");
  const nameInput = document.getElementById("guest-name");
  const nameHint = document.getElementById("name-hint");
  const nameError = document.getElementById("name-error");
  const countError = document.getElementById("count-error");
  const mardoInput = document.getElementById("mardo-count");
  const bairoInput = document.getElementById("bairo-count");
  const submitBtn = document.getElementById("submit-btn");
  const declineBtn = document.getElementById("decline-btn");
  const statusBanner = document.getElementById("form-status");
  const suggestionsList = document.getElementById("guest-suggestions");

  const confirmationView = document.getElementById("confirmation-view");
  const confirmBadge = document.getElementById("confirm-badge");
  const confirmHeading = document.getElementById("confirm-heading");
  const confirmMessage = document.getElementById("confirm-message");
  const confirmSummary = document.getElementById("confirm-summary");
  const editResponseBtn = document.getElementById("edit-response-btn");

  const inviteDialog = document.getElementById("invite-dialog");
  const openInviteBtn = document.getElementById("open-invite-btn");
  const closeInviteBtn = document.getElementById("close-invite-btn");

  // Invite modal controls
  openInviteBtn.addEventListener("click", () => inviteDialog.showModal());
  closeInviteBtn.addEventListener("click", () => inviteDialog.close());
  inviteDialog.addEventListener("click", (e) => {
    const rect = inviteDialog.getBoundingClientRect();
    const outside =
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom;
    if (outside) inviteDialog.close();
  });

  // Load guest list suggestions if already populated in Google Sheets
  async function loadGuestSuggestions() {
    if (!API_URL) return;
    try {
      const res = await fetch(`${API_URL}?action=guestList`, { method: "GET" });
      if (!res.ok) return;
      const data = await res.json();
      const names = Array.isArray(data.guestList) ? data.guestList : [];
      if (names.length > 0) {
        suggestionsList.innerHTML = "";
        names.forEach((n) => {
          const opt = document.createElement("option");
          opt.value = n;
          suggestionsList.appendChild(opt);
        });
        nameHint.textContent = "Start typing your name and select from the suggestions if listed.";
      }
    } catch {
      // Silently ignore if offline or not yet configured; free-text input still works smoothly.
    }
  }

  function parseCount(inputEl) {
    const n = parseInt(String(inputEl.value).replace(/\D/g, ""), 10);
    return Number.isFinite(n) && n >= 0 ? Math.min(n, 99) : 0;
  }

  function sanitizeCountInput(inputEl) {
    inputEl.value = String(parseCount(inputEl));
  }

  [mardoInput, bairoInput].forEach((input) => {
    input.addEventListener("input", () => {
      countError.textContent = "";
      const digits = input.value.replace(/\D/g, "");
      if (digits !== input.value) input.value = digits;
    });
    input.addEventListener("blur", () => sanitizeCountInput(input));
  });

  document.querySelectorAll(".stepper-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = document.getElementById(btn.dataset.target);
      const step = parseInt(btn.dataset.step, 10);
      const next = Math.max(0, Math.min(99, parseCount(target) + step));
      target.value = String(next);
      countError.textContent = "";
    });
  });

  // Validation on blur (after interaction) and clear on input
  nameInput.addEventListener("input", () => {
    nameError.textContent = "";
    nameInput.removeAttribute("aria-invalid");
  });

  nameInput.addEventListener("blur", () => {
    if (nameInput.value.trim().length === 0 && nameInput.dataset.touched === "true") {
      showNameError("Please enter your name.");
    }
  });

  nameInput.addEventListener("change", () => {
    nameInput.dataset.touched = "true";
  });

  function showNameError(msg) {
    nameError.textContent = msg;
    nameInput.setAttribute("aria-invalid", "true");
  }

  function showStatus(msg, isError = false) {
    statusBanner.textContent = msg;
    statusBanner.classList.remove("visually-hidden", "status-banner--error", "status-banner--warn");
    if (isError) statusBanner.classList.add("status-banner--error");
  }

  function hideStatus() {
    statusBanner.textContent = "";
    statusBanner.classList.add("visually-hidden");
  }

  function setBusy(busy) {
    submitBtn.disabled = busy;
    declineBtn.disabled = busy;
    submitBtn.textContent = busy ? "Saving..." : "Confirm Attendance";
  }

  function saveLocallyFallback(payload) {
    const existing = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY) || "[]");
    const norm = payload.name.trim().toLowerCase();
    const idx = existing.findIndex((r) => (r.name || "").trim().toLowerCase() === norm);
    const entry = {
      timestamp: new Date().toISOString(),
      name: payload.name,
      mardo: payload.mardo,
      bairo: payload.bairo,
      total: payload.mardo + payload.bairo,
      status: payload.status,
      source: "RSVP Form (Local Preview)"
    };
    if (idx >= 0) existing[idx] = entry;
    else existing.push(entry);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(existing));
  }

  async function submitRsvp(isDecline) {
    hideStatus();
    const name = nameInput.value.trim();
    if (!name) {
      showNameError("Please enter your name first.");
      nameInput.focus();
      return;
    }

    const mardo = isDecline ? 0 : parseCount(mardoInput);
    const bairo = isDecline ? 0 : parseCount(bairoInput);

    if (!isDecline && mardo + bairo === 0) {
      countError.textContent = 'Please add at least 1 Mardo or Bairo, or tap "Imkan nathi" below.';
      mardoInput.focus();
      return;
    }

    const payload = {
      action: "submitRsvp",
      name,
      mardo,
      bairo,
      status: isDecline ? "Declined" : "Attending",
      source: "RSVP Form"
    };

    setBusy(true);
    try {
      if (API_URL) {
        const res = await fetch(API_URL, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error("Network response was not ok");
        const result = await res.json();
        if (result.error) throw new Error(result.error);
      } else {
        // Local preview mode before Apps Script URL is configured
        saveLocallyFallback(payload);
      }
      renderConfirmation(payload);
    } catch (err) {
      showStatus("Could not save right now. Please check your internet and try again.", true);
    } finally {
      setBusy(false);
    }
  }

  function renderConfirmation(payload) {
    form.hidden = true;
    confirmationView.hidden = false;

    const isDeclined = payload.status === "Declined";
    confirmBadge.textContent = isDeclined ? "—" : "✓";
    confirmBadge.classList.toggle("confirmation-badge--declined", isDeclined);

    confirmHeading.textContent = isDeclined ? "Response Noted" : "JazakAllah Khair!";
    confirmMessage.textContent = isDeclined
      ? "Thank you for letting us know (Imkan nathi)."
      : "We look forward to welcoming you and your family.";

    confirmSummary.innerHTML = "";
    const rows = [
      ["Name", payload.name],
      ["Status", isDeclined ? "Imkan nathi" : "Attending"],
      ["Mardo", String(payload.mardo)],
      ["Bairo", String(payload.bairo)]
    ];
    rows.forEach(([label, val]) => {
      const div = document.createElement("div");
      const strong = document.createElement("strong");
      strong.textContent = `${label}: `;
      const span = document.createElement("span");
      span.textContent = val;
      div.append(strong, span);
      confirmSummary.appendChild(div);
    });
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    submitRsvp(false);
  });

  declineBtn.addEventListener("click", () => {
    submitRsvp(true);
  });

  editResponseBtn.addEventListener("click", () => {
    confirmationView.hidden = true;
    form.hidden = false;
    nameInput.focus();
  });

  loadGuestSuggestions();
})();
