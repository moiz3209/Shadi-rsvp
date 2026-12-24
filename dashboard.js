(() => {
  const cfg = window.SHADI_CONFIG || {};
  const API_URL = (cfg.APPS_SCRIPT_URL || "").trim();
  const EXPECTED_PIN = String(cfg.DASHBOARD_PIN || "sakina1448");
  const PIN_SESSION_KEY = "shadi_dash_unlocked_v1";
  const LOCAL_RESPONSES_KEY = "shadi_rsvp_local_responses_v1";
  const LOCAL_GUESTLIST_KEY = "shadi_rsvp_local_guestlist_v1";
  const LOCAL_COPY_KEY = "shadi_rsvp_local_copy_v1";

  // Elements
  const pinGate = document.getElementById("pin-gate");
  const pinForm = document.getElementById("pin-form");
  const pinInput = document.getElementById("pin-input");
  const pinError = document.getElementById("pin-error");
  const togglePinBtn = document.getElementById("toggle-pin-btn");
  const dashboardMain = document.getElementById("dashboard-main");
  const setupBanner = document.getElementById("setup-banner");
  const dashStatus = document.getElementById("dash-status");

  const kpiMardo = document.getElementById("kpi-mardo");
  const kpiBairo = document.getElementById("kpi-bairo");
  const kpiTotal = document.getElementById("kpi-total");
  const kpiResponded = document.getElementById("kpi-responded");
  const kpiRespondedSub = document.getElementById("kpi-responded-sub");

  const progressSummary = document.getElementById("progress-summary");
  const progAttending = document.getElementById("prog-attending");
  const progDeclined = document.getElementById("prog-declined");
  const legAttending = document.getElementById("leg-attending");
  const legDeclined = document.getElementById("leg-declined");
  const legPending = document.getElementById("leg-pending");

  const searchInput = document.getElementById("guest-search");
  const filterTabs = document.querySelectorAll(".filter-tab");
  const tbody = document.getElementById("guest-tbody");

  const countAll = document.getElementById("count-all");
  const countPending = document.getElementById("count-pending");
  const countAttending = document.getElementById("count-attending");
  const countDeclined = document.getElementById("count-declined");

  const refreshBtn = document.getElementById("refresh-btn");
  const exportCsvBtn = document.getElementById("export-csv-btn");
  const lockBtn = document.getElementById("lock-btn");

  // Guestlist dialog
  const guestlistDialog = document.getElementById("guestlist-dialog");
  const openGuestlistBtn = document.getElementById("open-guestlist-btn");
  const closeGuestlistBtn = document.getElementById("close-guestlist-btn");
  const cancelGuestlistBtn = document.getElementById("cancel-guestlist-btn");
  const guestlistForm = document.getElementById("guestlist-form");
  const guestlistFile = document.getElementById("guestlist-file");
  const guestlistText = document.getElementById("guestlist-text");
  const guestlistPreview = document.getElementById("guestlist-count-preview");
  const saveGuestlistBtn = document.getElementById("save-guestlist-btn");

  // Edit dialog
  const editDialog = document.getElementById("edit-dialog");
  const closeEditBtn = document.getElementById("close-edit-btn");
  const editForm = document.getElementById("edit-form");
  const editName = document.getElementById("edit-name");
  const editMardo = document.getElementById("edit-mardo");
  const editBairo = document.getElementById("edit-bairo");
  const editDeclineBtn = document.getElementById("edit-decline-btn");
  const saveEditBtn = document.getElementById("save-edit-btn");

  let state = {
    responses: [],
    guestList: [],
    mergedRows: [],
    filter: "all",
    query: ""
  };

  function normalizeName(name) {
    return String(name || "")
      .trim()
      .replace(/\s+/g, " ")
      .toLowerCase();
  }

  function showDashStatus(msg, isError = false) {
    dashStatus.textContent = msg;
    dashStatus.classList.remove("visually-hidden", "status-banner--error", "status-banner--warn");
    if (isError) dashStatus.classList.add("status-banner--error");
  }

  function hideDashStatus() {
    dashStatus.textContent = "";
    dashStatus.classList.add("visually-hidden");
  }

  // PIN Handling
  togglePinBtn.addEventListener("click", () => {
    const showing = pinInput.type === "text";
    pinInput.type = showing ? "password" : "text";
    togglePinBtn.setAttribute("aria-pressed", String(!showing));
    togglePinBtn.textContent = showing ? "Show" : "Hide";
  });

  pinInput.addEventListener("input", () => {
    pinError.textContent = "";
    pinInput.removeAttribute("aria-invalid");
  });

  pinForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (pinInput.value.trim() === EXPECTED_PIN) {
      sessionStorage.setItem(PIN_SESSION_KEY, "1");
      unlockDashboard();
    } else {
      pinError.textContent = "Incorrect PIN. Please try again.";
      pinInput.setAttribute("aria-invalid", "true");
      pinInput.focus();
    }
  });

  lockBtn.addEventListener("click", () => {
    sessionStorage.removeItem(PIN_SESSION_KEY);
    pinInput.value = "";
    dashboardMain.hidden = true;
    pinGate.hidden = false;
    pinInput.focus();
  });

  function unlockDashboard() {
    pinGate.hidden = true;
    dashboardMain.hidden = false;
    setupBanner.hidden = Boolean(API_URL);
    loadDashboardData();
  }

  async function loadDashboardData() {
    hideDashStatus();
    refreshBtn.disabled = true;
    refreshBtn.textContent = "Loading...";
    try {
      if (API_URL) {
        const res = await fetch(`${API_URL}?action=dashboard`, { method: "GET" });
        if (!res.ok) throw new Error("Failed to fetch dashboard data");
        const data = await res.json();
        state.responses = Array.isArray(data.responses) ? data.responses : [];
        state.guestList = Array.isArray(data.guestList) ? data.guestList : [];
      } else {
        state.responses = JSON.parse(localStorage.getItem(LOCAL_RESPONSES_KEY) || "[]");
        state.guestList = JSON.parse(localStorage.getItem(LOCAL_GUESTLIST_KEY) || "[]");
      }
      recomputeAndRender();
    } catch {
      showDashStatus("Unable to load data from Google Sheets. Please verify your Apps Script URL.", true);
    } finally {
      refreshBtn.disabled = false;
      refreshBtn.textContent = "Refresh";
    }
  }

  function recomputeAndRender() {
    const responseMap = new Map();
    state.responses.forEach((r) => {
      const key = normalizeName(r.name);
      if (!key) return;
      responseMap.set(key, {
        name: r.name.trim(),
        mardo: Number(r.mardo) || 0,
        bairo: Number(r.bairo) || 0,
        status: r.status === "Declined" ? "Declined" : "Attending",
        timestamp: r.timestamp || "",
        inGuestList: false
      });
    });

    const merged = [];
    const seen = new Set();

    // Start with uploaded GuestList so pending names appear
    state.guestList.forEach((guestName) => {
      const clean = String(guestName || "").trim();
      const key = normalizeName(clean);
      if (!key || seen.has(key)) return;
      seen.add(key);

      const resp = responseMap.get(key);
      if (resp) {
        merged.push({ ...resp, inGuestList: true });
      } else {
        merged.push({
          name: clean,
          mardo: 0,
          bairo: 0,
          status: "Pending",
          timestamp: "",
          inGuestList: true
        });
      }
    });

    // Append any responses whose names weren't in the GuestList
    responseMap.forEach((resp, key) => {
      if (!seen.has(key)) {
        seen.add(key);
        merged.push({ ...resp, inGuestList: false });
      }
    });

    state.mergedRows = merged;
    renderSummary();
    renderTable();
  }

  function renderSummary() {
    let totalMardo = 0;
    let totalBairo = 0;
    let attendingCount = 0;
    let declinedCount = 0;
    let pendingCount = 0;

    state.mergedRows.forEach((row) => {
      if (row.status === "Attending") {
        attendingCount += 1;
        totalMardo += row.mardo;
        totalBairo += row.bairo;
      } else if (row.status === "Declined") {
        declinedCount += 1;
      } else {
        pendingCount += 1;
      }
    });

    const respondedCount = attendingCount + declinedCount;
    const expectedTarget = Number(cfg.EXPECTED_INVITES) || 0;
    const hasGuestList = state.guestList.length > 0;
    const totalHouseholds = hasGuestList ? state.mergedRows.length : Math.max(expectedTarget, respondedCount);
    const effectivePending = hasGuestList ? pendingCount : Math.max(0, totalHouseholds - respondedCount);

    kpiMardo.textContent = String(totalMardo);
    kpiBairo.textContent = String(totalBairo);
    kpiTotal.textContent = String(totalMardo + totalBairo);
    kpiResponded.textContent =
      totalHouseholds > 0 ? `${respondedCount} / ${totalHouseholds}` : String(respondedCount);
    kpiRespondedSub.textContent = `${effectivePending} pending`;

    const denom = totalHouseholds > 0 ? totalHouseholds : 1;
    const pctAttending = (attendingCount / denom) * 100;
    const pctDeclined = (declinedCount / denom) * 100;
    const pctResponded = totalHouseholds > 0 ? Math.round((respondedCount / denom) * 100) : 0;

    progAttending.style.width = `${pctAttending}%`;
    progDeclined.style.width = `${pctDeclined}%`;
    progressSummary.textContent =
      totalHouseholds > 0
        ? `${respondedCount} of ${totalHouseholds} (${pctResponded}%) responded`
        : "0% responded";

    legAttending.textContent = String(attendingCount);
    legDeclined.textContent = String(declinedCount);
    legPending.textContent = String(effectivePending);

    countAll.textContent = String(state.mergedRows.length);
    countPending.textContent = String(pendingCount);
    countAttending.textContent = String(attendingCount);
    countDeclined.textContent = String(declinedCount);
  }

  function renderTable() {
    const q = normalizeName(state.query);
    const filtered = state.mergedRows.filter((row) => {
      if (state.filter === "pending" && row.status !== "Pending") return false;
      if (state.filter === "attending" && row.status !== "Attending") return false;
      if (state.filter === "declined" && row.status !== "Declined") return false;
      if (q && !normalizeName(row.name).includes(q)) return false;
      return true;
    });

    tbody.innerHTML = "";
    if (filtered.length === 0) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 6;
      td.textContent =
        state.mergedRows.length === 0
          ? "No responses or guest list uploaded yet."
          : "No guests match your search or filter.";
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    filtered.forEach((row) => {
      const tr = document.createElement("tr");

      const th = document.createElement("th");
      th.scope = "row";
      th.textContent = row.name;

      const tdStatus = document.createElement("td");
      tdStatus.dataset.label = "Status";
      const pill = document.createElement("span");
      const statusSlug = row.status.toLowerCase();
      pill.className = `status-pill status-pill--${statusSlug}`;
      pill.textContent = row.status === "Declined" ? "Imkan nathi" : row.status;
      tdStatus.appendChild(pill);

      const tdMardo = document.createElement("td");
      tdMardo.dataset.label = "Mardo";
      tdMardo.textContent = row.status === "Pending" ? "—" : String(row.mardo);

      const tdBairo = document.createElement("td");
      tdBairo.dataset.label = "Bairo";
      tdBairo.textContent = row.status === "Pending" ? "—" : String(row.bairo);

      const tdTotal = document.createElement("td");
      tdTotal.dataset.label = "Total";
      tdTotal.textContent = row.status === "Pending" ? "—" : String(row.mardo + row.bairo);

      const tdAction = document.createElement("td");
      tdAction.dataset.label = "Action";
      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn btn-outline btn-sm";
      editBtn.textContent = row.status === "Pending" ? "Mark" : "Edit";
      editBtn.addEventListener("click", () => openEditModal(row));
      tdAction.appendChild(editBtn);

      tr.append(th, tdStatus, tdMardo, tdBairo, tdTotal, tdAction);
      tbody.appendChild(tr);
    });
  }

  // Search & Filter events
  searchInput.addEventListener("input", () => {
    state.query = searchInput.value;
    renderTable();
  });

  filterTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      state.filter = tab.dataset.filter;
      filterTabs.forEach((t) => t.setAttribute("aria-pressed", String(t === tab)));
      renderTable();
    });
  });

  refreshBtn.addEventListener("click", loadDashboardData);

  // Guest List Upload / Paste Modal
  function parseGuestLines(rawText) {
    const lines = String(rawText || "")
      .split(/\r?\n/)
      .map((line) => {
        // Support CSV rows by taking the first column and stripping quotes
        const firstCol = line.split(",")[0] || "";
        return firstCol.replace(/^["']|["']$/g, "").trim();
      })
      .filter((line) => line.length > 0 && line.toLowerCase() !== "name");

    const unique = [];
    const seen = new Set();
    lines.forEach((n) => {
      const key = normalizeName(n);
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(n);
      }
    });
    return unique;
  }

  function updateGuestListPreview() {
    const parsed = parseGuestLines(guestlistText.value);
    guestlistPreview.textContent = `${parsed.length} unique names detected`;
  }

  openGuestlistBtn.addEventListener("click", () => {
    guestlistText.value = state.guestList.join("\n");
    updateGuestListPreview();
    guestlistDialog.showModal();
  });

  closeGuestlistBtn.addEventListener("click", () => guestlistDialog.close());
  cancelGuestlistBtn.addEventListener("click", () => guestlistDialog.close());

  guestlistFile.addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const text = await file.text();
    guestlistText.value = text;
    updateGuestListPreview();
  });

  guestlistText.addEventListener("input", updateGuestListPreview);

  guestlistForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const names = parseGuestLines(guestlistText.value);
    saveGuestlistBtn.disabled = true;
    saveGuestlistBtn.textContent = "Saving...";

    try {
      if (API_URL) {
        const res = await fetch(API_URL, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ action: "saveGuestList", guestList: names })
        });
        if (!res.ok) throw new Error("Failed to save guest list");
      } else {
        localStorage.setItem(LOCAL_GUESTLIST_KEY, JSON.stringify(names));
      }
      state.guestList = names;
      recomputeAndRender();
      guestlistDialog.close();
      showDashStatus(`Saved ${names.length} names to the broadcast guest list and tallied responses.`);
    } catch {
      showDashStatus("Could not save guest list. Please check your connection.", true);
    } finally {
      saveGuestlistBtn.disabled = false;
      saveGuestlistBtn.textContent = "Save & Tally";
    }
  });

  // Edit / Manual RSVP Modal
  function openEditModal(row) {
    editName.value = row.name;
    editMardo.value = String(row.mardo || 0);
    editBairo.value = String(row.bairo || 0);
    editDialog.showModal();
  }

  closeEditBtn.addEventListener("click", () => editDialog.close());

  async function saveManualEntry(isDecline) {
    const name = editName.value.trim();
    if (!name) return;
    const mardo = isDecline ? 0 : Math.max(0, parseInt(editMardo.value.replace(/\D/g, ""), 10) || 0);
    const bairo = isDecline ? 0 : Math.max(0, parseInt(editBairo.value.replace(/\D/g, ""), 10) || 0);
    const status = isDecline || mardo + bairo === 0 ? "Declined" : "Attending";

    saveEditBtn.disabled = true;
    editDeclineBtn.disabled = true;

    const payload = {
      action: "submitRsvp",
      name,
      mardo,
      bairo,
      status,
      source: "Host Dashboard"
    };

    try {
      if (API_URL) {
        const res = await fetch(API_URL, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error("Failed");
        await loadDashboardData();
      } else {
        const list = JSON.parse(localStorage.getItem(LOCAL_RESPONSES_KEY) || "[]");
        const norm = normalizeName(name);
        const idx = list.findIndex((r) => normalizeName(r.name) === norm);
        const entry = {
          timestamp: new Date().toISOString(),
          name,
          mardo,
          bairo,
          total: mardo + bairo,
          status,
          source: "Host Dashboard"
        };
        if (idx >= 0) list[idx] = entry;
        else list.push(entry);
        localStorage.setItem(LOCAL_RESPONSES_KEY, JSON.stringify(list));
        state.responses = list;
        recomputeAndRender();
      }
      editDialog.close();
      showDashStatus(`Updated RSVP for ${name}.`);
    } catch {
      showDashStatus("Could not update RSVP. Please try again.", true);
    } finally {
      saveEditBtn.disabled = false;
      editDeclineBtn.disabled = false;
    }
  }

  editForm.addEventListener("submit", (e) => {
    e.preventDefault();
    saveManualEntry(false);
  });

  editDeclineBtn.addEventListener("click", () => {
    saveManualEntry(true);
  });

  // Export CSV
  exportCsvBtn.addEventListener("click", () => {
    const header = ["Name", "Status", "Mardo", "Bairo", "Total"];
    const lines = [header.join(",")];
    state.mergedRows.forEach((r) => {
      const statusLabel = r.status === "Declined" ? "Imkan nathi" : r.status;
      const safeName = `"${String(r.name).replace(/"/g, '""')}"`;
      lines.push([safeName, statusLabel, r.mardo, r.bairo, r.mardo + r.bairo].join(","));
    });
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "shadi-rsvp-tally.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });

  // Wording Editor Modal
  const wordingDialog = document.getElementById("wording-dialog");
  const openWordingBtn = document.getElementById("open-wording-btn");
  const closeWordingBtn = document.getElementById("close-wording-btn");
  const wordingForm = document.getElementById("wording-form");
  const resetWordingBtn = document.getElementById("reset-wording-btn");
  const saveWordingBtn = document.getElementById("save-wording-btn");
  const WORDING_KEYS = [
    "coupleTitle",
    "kicker",
    "dateText",
    "timeText",
    "venueText",
    "countsLegend",
    "mardoLabel",
    "bairoLabel",
    "confirmBtn",
    "declineBtn",
    "calendarBtnText"
  ];

  function getActiveWording() {
    const base = { ...(cfg.COPY || {}) };
    try {
      const local = JSON.parse(localStorage.getItem(LOCAL_COPY_KEY) || "null");
      if (local && typeof local === "object") return { ...base, ...local };
    } catch {
      // ignore
    }
    return base;
  }

  function populateWordingInputs(copyObj) {
    WORDING_KEYS.forEach((key) => {
      const el = document.getElementById(`w-${key}`);
      if (el) el.value = copyObj[key] || "";
    });
  }

  openWordingBtn.addEventListener("click", () => {
    populateWordingInputs(getActiveWording());
    wordingDialog.showModal();
  });

  closeWordingBtn.addEventListener("click", () => wordingDialog.close());

  resetWordingBtn.addEventListener("click", () => {
    populateWordingInputs(cfg.COPY || {});
  });

  wordingForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const updated = {};
    WORDING_KEYS.forEach((key) => {
      const el = document.getElementById(`w-${key}`);
      if (el && el.value.trim()) updated[key] = el.value.trim();
    });

    saveWordingBtn.disabled = true;
    saveWordingBtn.textContent = "Saving...";
    try {
      localStorage.setItem(LOCAL_COPY_KEY, JSON.stringify(updated));
      if (API_URL) {
        const res = await fetch(API_URL, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ action: "saveSettings", settings: updated })
        });
        if (!res.ok) throw new Error("Failed");
      }
      wordingDialog.close();
      showDashStatus("Saved RSVP form wording updates.");
    } catch {
      showDashStatus("Saved locally, but could not sync wording to Google Sheets.", true);
    } finally {
      saveWordingBtn.disabled = false;
      saveWordingBtn.textContent = "Save Wording";
    }
  });

  // Auto-unlock if already unlocked in this tab session
  if (sessionStorage.getItem(PIN_SESSION_KEY) === "1") {
    unlockDashboard();
  }
})();
