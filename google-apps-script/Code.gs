// Google Apps Script backend for Sakina & Mohammed Shadi RSVP
// Paste this into Extensions -> Apps Script inside your Google Sheet,
// then Deploy -> New deployment -> Web app (Execute as: Me, Who has access: Anyone).

const RESPONSES_SHEET = "Responses";
const GUESTLIST_SHEET = "GuestList";
const SETTINGS_SHEET = "Settings";

function normalizeName_(name) {
  return String(name || "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

function getOrCreateSheets_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  let respSheet = ss.getSheetByName(RESPONSES_SHEET);
  if (!respSheet) {
    respSheet = ss.insertSheet(RESPONSES_SHEET);
    respSheet.appendRow(["Timestamp", "Name", "NormalizedName", "Mardo", "Bairo", "Total", "Status", "Source"]);
    respSheet.setFrozenRows(1);
  }

  let guestSheet = ss.getSheetByName(GUESTLIST_SHEET);
  if (!guestSheet) {
    guestSheet = ss.insertSheet(GUESTLIST_SHEET);
    guestSheet.appendRow(["Name", "NormalizedName"]);
    guestSheet.setFrozenRows(1);
  }

  let settingsSheet = ss.getSheetByName(SETTINGS_SHEET);
  if (!settingsSheet) {
    settingsSheet = ss.insertSheet(SETTINGS_SHEET);
    settingsSheet.appendRow(["Key", "Value"]);
    settingsSheet.setFrozenRows(1);
  }

  return { respSheet, guestSheet, settingsSheet };
}

function readGuestList_(guestSheet) {
  const lastRow = guestSheet.getLastRow();
  if (lastRow < 2) return [];
  const values = guestSheet.getRange(2, 1, lastRow - 1, 1).getValues();
  return values
    .map((r) => String(r[0] || "").trim())
    .filter((n) => n.length > 0);
}

function readSettings_(settingsSheet) {
  const lastRow = settingsSheet.getLastRow();
  if (lastRow < 2) return {};
  const values = settingsSheet.getRange(2, 1, lastRow - 1, 2).getValues();
  const out = {};
  values.forEach((r) => {
    const k = String(r[0] || "").trim();
    const v = String(r[1] || "").trim();
    if (k && v) out[k] = v;
  });
  return out;
}

function readResponses_(respSheet) {
  const lastRow = respSheet.getLastRow();
  if (lastRow < 2) return [];
  const values = respSheet.getRange(2, 1, lastRow - 1, 8).getValues();
  return values
    .filter((r) => String(r[1] || "").trim().length > 0)
    .map((r) => ({
      timestamp: r[0] ? new Date(r[0]).toISOString() : "",
      name: String(r[1] || "").trim(),
      mardo: Number(r[3]) || 0,
      bairo: Number(r[4]) || 0,
      total: Number(r[5]) || 0,
      status: String(r[6] || "Attending"),
      source: String(r[7] || "RSVP Form")
    }));
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || "dashboard";
  const { respSheet, guestSheet, settingsSheet } = getOrCreateSheets_();

  if (action === "guestList") {
    return jsonResponse_({
      guestList: readGuestList_(guestSheet),
      settings: readSettings_(settingsSheet)
    });
  }

  return jsonResponse_({
    guestList: readGuestList_(guestSheet),
    responses: readResponses_(respSheet),
    settings: readSettings_(settingsSheet)
  });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    const { respSheet, guestSheet, settingsSheet } = getOrCreateSheets_();

    if (body.action === "saveSettings") {
      const incoming = body.settings && typeof body.settings === "object" ? body.settings : {};
      const rows = Object.keys(incoming)
        .filter((k) => String(incoming[k] || "").trim().length > 0)
        .map((k) => [k, String(incoming[k]).trim()]);
      settingsSheet.clearContents();
      settingsSheet.appendRow(["Key", "Value"]);
      if (rows.length > 0) {
        settingsSheet.getRange(2, 1, rows.length, 2).setValues(rows);
      }
      return jsonResponse_({ ok: true, count: rows.length });
    }

    if (body.action === "saveGuestList") {
      const incoming = Array.isArray(body.guestList) ? body.guestList : [];
      const seen = {};
      const rows = [];
      incoming.forEach((raw) => {
        const clean = String(raw || "").trim();
        const norm = normalizeName_(clean);
        if (clean && !seen[norm]) {
          seen[norm] = true;
          rows.push([clean, norm]);
        }
      });

      guestSheet.clearContents();
      guestSheet.appendRow(["Name", "NormalizedName"]);
      if (rows.length > 0) {
        guestSheet.getRange(2, 1, rows.length, 2).setValues(rows);
      }
      return jsonResponse_({ ok: true, count: rows.length });
    }

    if (body.action === "submitRsvp") {
      const name = String(body.name || "").trim();
      if (!name) return jsonResponse_({ error: "Name is required." });

      const norm = normalizeName_(name);
      const mardo = Math.max(0, parseInt(body.mardo, 10) || 0);
      const bairo = Math.max(0, parseInt(body.bairo, 10) || 0);
      const total = mardo + bairo;
      const status = body.status === "Declined" || total === 0 ? "Declined" : "Attending";
      const source = String(body.source || "RSVP Form");
      const now = new Date();

      const lastRow = respSheet.getLastRow();
      let matchRow = -1;
      if (lastRow >= 2) {
        const norms = respSheet.getRange(2, 3, lastRow - 1, 1).getValues();
        for (let i = 0; i < norms.length; i++) {
          if (String(norms[i][0] || "") === norm) {
            matchRow = i + 2;
            break;
          }
        }
      }

      const rowValues = [now, name, norm, mardo, bairo, total, status, source];
      if (matchRow > 0) {
        respSheet.getRange(matchRow, 1, 1, 8).setValues([rowValues]);
      } else {
        respSheet.appendRow(rowValues);
      }

      return jsonResponse_({ ok: true, name, mardo, bairo, total, status });
    }

    return jsonResponse_({ error: "Unknown action." });
  } catch (err) {
    return jsonResponse_({ error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
