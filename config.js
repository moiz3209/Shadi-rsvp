// Configuration & Editable Wording for Sakina & Mohammed Shadi RSVP
// Edit any text inside COPY or CALENDAR below to update the RSVP page wording.
window.SHADI_CONFIG = {
  APPS_SCRIPT_URL: "https://script.google.com/macros/s/AKfycbwL5qdYkW76x1aYrfpehLu4mph-F8pI60LzAenl93Mth5WV9HD4iaFPpnSDOGcGfKA/exec",
  DASHBOARD_PIN: "sakina1448",
  EXPECTED_INVITES: 130,

  // All visible front-end wording (can also be overridden from the Host Dashboard)
  COPY: {
    pageTitle: "Sakina & Mohammed — Shadi RSVP",
    bismillahMark: "٧٨٦",
    kicker: "Shadi Invitation & RSVP",
    coupleTitle: "Sakina & Mohammed",
    dateText: "Thursday, 31 Dec 2026 (23 Rajab 1448H)",
    timeText: "8:00 PM",
    venueText: "Hadiqate Mufaddal, 1st Floor, Front Side (Begumwadi)",
    viewInviteBtn: "View Invitation Card",

    nameLabel: "Your Name",
    namePlaceholder: "Enter your full name",
    nameHint: "Please enter the invitee / household name.",
    nameHintSuggestions: "Start typing your name and select from the suggestions if listed.",

    countsLegend: "How many will attend from your house?",
    mardoLabel: "Mardo",
    mardoSub: "Men / Gents",
    bairoLabel: "Bairo",
    bairoSub: "Women / Ladies",

    confirmBtn: "Confirm Attendance",
    declineBtn: "Imkan nathi",
    declineBtnSub: "Unable to attend (0 Mardo, 0 Bairo)",

    thankYouHeading: "JazakAllah Khair!",
    thankYouMessage: "We look forward to welcoming you and your family.",
    declinedHeading: "Response Noted",
    declinedMessage: "Thank you for letting us know (Imkan nathi).",
    calendarBtnText: "Add to Google Calendar",
    updateResponseBtn: "Update Response"
  },

  // Google Calendar event details (populated when a guest confirms attendance)
  CALENDAR: {
    title: "Sakina & Mohammed — Shadi Jaman",
    startLocal: "20261231T200000", // YYYYMMDDTHHmmss (31 Dec 2026, 8:00 PM)
    endLocal: "20261231T230000",   // YYYYMMDDTHHmmss (31 Dec 2026, 11:00 PM)
    timeZone: "Asia/Kolkata",
    location: "Hadiqate Mufaddal, 1st Floor, Front Side (Begumwadi)",
    details: "Shadi Jaman of Sakina & Mohammed."
  }
};
