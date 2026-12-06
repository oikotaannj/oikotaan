/**
 * Receives registrations from /register/saraswati-puja-2027/, writes one row
 * per family member to a Google Sheet, and emails the family its total.
 *
 * Setup (signed in as the organisation account):
 *  1. script.google.com > New project, paste this file.
 *  2. Prices are not set here. They come from the event's Registration section
 *     in the site editor, published at PRICES_URL. This script recalculates
 *     the total itself from those and never trusts the browser's number.
 *  3. Run setup() once and approve the permissions.
 *  4. Deploy > New deployment > Web app. Execute as: Me. Who has access:
 *     Anyone. Copy the /exec URL into src/lib/registration.ts as `endpoint`.
 *  Re-deploy (new version) after any later edit to this file.
 */

const EVENT = "Saraswati Puja 2027";
const ORG_EMAIL = "oikotaanassociationofusa@gmail.com";
const PRICES_URL = "https://www.oikotaannj.org/register/saraswati-puja-2027/prices.json";
const GROUPS = ["adult", "child", "little"]; // per-person age groups (non-members)
// Non-members pay per person by age group. Members pay one flat price: the
// family price however many are coming, or the single price for one person.
const MEMBERSHIPS = ["non-member", "member-family", "member-single"];
const PRICE_KEYS = ["adult", "child", "little", "memberFamily", "memberSingle"];
const MEMBERSHIP_LABELS = {
  "non-member": "Not a member",
  "member-family": "Member family",
  "member-single": "Single member",
};
const LABELS = { adult: "adult, 16 and over", child: "child, 6 to 15", little: "child, under 6" };
const ZELLE_EMAIL = ORG_EMAIL; // the address registered with Zelle
const MAX_MEMBERS = 20;

// Zelle QR shown in the confirmation email. This is a PLACEHOLDER image. To use
// the real one: base64-encode the PNG (macOS: base64 -i qr.png | tr -d '\n'),
// paste it below, and set QR_IS_PLACEHOLDER to false.
const QR_IS_PLACEHOLDER = true;
const QR_PNG_BASE64 =
  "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";

function buildHtml(members, total, id, placeholderNote, prices, membership) {
  const cell = "padding:8px 12px;border-bottom:1px solid #eadfd6;";
  const rows = members
    .map(
      (m) =>
        "<tr><td style='" +
        cell +
        "'>" +
        escapeHtml(m.name) +
        "</td>" +
        "<td style='" +
        cell +
        "'>" +
        escapeHtml(LABELS[m.group]) +
        "</td>" +
        "<td style='" +
        cell +
        "'>" +
        escapeHtml(m.meal) +
        "</td>" +
        "<td style='" +
        cell +
        "text-align:right;'>" +
        (membership === "non-member" ? "$" + prices[m.group] : "included") +
        "</td></tr>",
    )
    .join("");
  return (
    "<div style='font-family:Arial,Helvetica,sans-serif;color:#2b211c;max-width:560px;margin:0 auto;'>" +
    "<h2 style='margin:0 0 4px;color:#9c2f1f;'>Thanks for your RSVP!</h2>" +
    "<p style='margin:0 0 16px;'>Please make the payment to confirm your registration for <strong>" +
    escapeHtml(EVENT) +
    "</strong>.</p>" +
    "<p style='margin:0 0 16px;font-size:14px;'>Membership: <strong>" +
    escapeHtml(MEMBERSHIP_LABELS[membership]) +
    "</strong></p>" +
    "<table style='width:100%;border-collapse:collapse;font-size:14px;'>" +
    "<tr style='background:#f7efe7;text-align:left;'><th style='padding:8px 12px;'>Name</th>" +
    "<th style='padding:8px 12px;'>Age group</th><th style='padding:8px 12px;'>Meal</th>" +
    "<th style='padding:8px 12px;text-align:right;'>Price</th></tr>" +
    rows +
    "<tr><td colspan='3' style='padding:10px 12px;font-weight:bold;'>Total to pay</td>" +
    "<td style='padding:10px 12px;font-weight:bold;text-align:right;font-size:18px;'>$" +
    total +
    "</td></tr>" +
    "</table>" +
    "<p style='margin:6px 0 20px;font-size:13px;color:#6b5d54;'>Reference: " +
    id +
    "</p>" +
    "<div style='background:#fbf6f0;border:1px solid #eadfd6;border-radius:12px;padding:20px;text-align:center;'>" +
    "<p style='margin:0 0 12px;font-weight:bold;font-size:16px;'>Pay by Zelle</p>" +
    "<img src='cid:zelleqr' width='220' height='220' alt='Zelle payment QR code' style='display:block;margin:0 auto;'>" +
    "<p style='margin:12px 0 4px;font-size:14px;'>Or send to this Zelle email:</p>" +
    "<p style='margin:0;font-size:16px;font-weight:bold;'>" +
    escapeHtml(ZELLE_EMAIL) +
    "</p>" +
    "<p style='margin:12px 0 0;font-size:13px;color:#6b5d54;'>Put your family name in the memo.</p>" +
    (placeholderNote
      ? "<p style='margin:12px 0 0;font-size:13px;font-weight:bold;color:#9c2f1f;'>" +
        escapeHtml(placeholderNote) +
        "</p>"
      : "") +
    "</div></div>"
  );
}

function escapeHtml(t) {
  return String(t)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function setup() {
  const ss = SpreadsheetApp.create(EVENT + " Registrations");
  ss.getSheets()[0]
    .setName("Members")
    .appendRow([
      "Submitted",
      "Family ID",
      "Contact",
      "Email",
      "Phone",
      "Member",
      "Group",
      "Meal",
      "Allergies",
      "Membership",
    ]);
  ss.insertSheet("Families").appendRow([
    "Submitted",
    "Family ID",
    "Contact",
    "Email",
    "Phone",
    "People",
    "Veg",
    "Non-veg",
    "Total ($)",
    "Paid?",
    "Membership",
  ]);
  PropertiesService.getScriptProperties().setProperty("SHEET_ID", ss.getId());
  Logger.log("Sheet: " + ss.getUrl());
}

// Stops typed text being run as a spreadsheet formula.
function safe(v) {
  v = String(v)
    .replace(/[\r\n]+/g, " ")
    .trim();
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}

function validate(p) {
  if (!p || typeof p !== "object") throw new Error("bad request");
  const contact = String(p.contact || "").trim();
  const email = String(p.email || "").trim();
  const phone = String(p.phone || "").trim();
  if (!contact || contact.length > 100) throw new Error("contact");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 120) throw new Error("email");
  if (!phone || phone.length > 30) throw new Error("phone");
  if (!Array.isArray(p.members) || p.members.length < 1 || p.members.length > MAX_MEMBERS)
    throw new Error("members");
  const members = p.members.map((m) => {
    const name = String(m.name || "").trim();
    if (!name || name.length > 80) throw new Error("member");
    if (GROUPS.indexOf(m.group) === -1) throw new Error("group");
    if (m.meal !== "veg" && m.meal !== "non-veg") throw new Error("meal");
    return { name, group: m.group, meal: m.meal };
  });
  // A form page cached from before memberships existed sends none: non-member.
  const membership = p.membership === undefined ? "non-member" : String(p.membership);
  if (MEMBERSHIPS.indexOf(membership) === -1) throw new Error("membership");
  if (membership === "member-single" && members.length !== 1) throw new Error("single");
  return {
    contact,
    email,
    phone,
    allergies: String(p.allergies || "").slice(0, 400),
    members,
    membership,
  };
}

function totalOf(members, membership, prices) {
  if (membership === "member-family") return prices.memberFamily;
  if (membership === "member-single") return prices.memberSingle;
  return members.reduce((sum, m) => sum + prices[m.group], 0);
}

// Reads the published prices, cached for 5 minutes so a busy signup day does
// not fetch the site on every submission. Returns null if they cannot be read
// or are not whole, sane numbers. The caller then refuses the registration:
// guessing a price, or treating a missing one as free, would mis-bill a family.
function loadPrices() {
  const cache = CacheService.getScriptCache();
  let raw = cache.get("prices");
  if (!raw) {
    try {
      const res = UrlFetchApp.fetch(PRICES_URL, { muteHttpExceptions: true });
      if (res.getResponseCode() !== 200) return null;
      raw = res.getContentText();
    } catch (err) {
      return null;
    }
  }
  let prices;
  try {
    prices = JSON.parse(raw);
  } catch (err) {
    return null;
  }
  const ok = PRICE_KEYS.every(
    (g) => typeof prices[g] === "number" && isFinite(prices[g]) && prices[g] >= 0,
  );
  if (!ok) return null;
  cache.put("prices", raw, 300);
  return prices;
}

function doPost(e) {
  const prices = loadPrices();
  if (!prices) return reply("prices unavailable");
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const p = validate(JSON.parse(e.postData.contents));

    // One email per address per minute, so the form cannot be used to spam someone.
    const cache = CacheService.getScriptCache();
    const key = "sent:" + p.email.toLowerCase();
    if (cache.get(key)) return reply("slow down");
    cache.put(key, "1", 60);

    const total = totalOf(p.members, p.membership, prices);
    const id = Utilities.getUuid().slice(0, 8);
    const now = new Date();
    const veg = p.members.filter((m) => m.meal === "veg").length;
    const ss = SpreadsheetApp.openById(
      PropertiesService.getScriptProperties().getProperty("SHEET_ID"),
    );
    const members = ss.getSheetByName("Members");
    p.members.forEach((m) =>
      members.appendRow([
        now,
        id,
        safe(p.contact),
        safe(p.email),
        safe(p.phone),
        safe(m.name),
        m.group,
        m.meal,
        safe(p.allergies),
        p.membership,
      ]),
    );
    ss.getSheetByName("Families").appendRow([
      now,
      id,
      safe(p.contact),
      safe(p.email),
      safe(p.phone),
      p.members.length,
      veg,
      p.members.length - veg,
      total,
      "",
      p.membership,
    ]);

    const placeholderNote = QR_IS_PLACEHOLDER
      ? "This QR code is a placeholder for testing. Do not use it to pay."
      : "";
    const textBody = [
      "Thanks for your RSVP for " + EVENT + "!",
      "Please make the payment to confirm your registration.",
      "Membership: " + MEMBERSHIP_LABELS[p.membership],
      "",
      ...p.members.map(
        (m) =>
          "  " +
          m.name +
          " (" +
          LABELS[m.group] +
          ", " +
          m.meal +
          "): " +
          (p.membership === "non-member" ? "$" + prices[m.group] : "included"),
      ),
      "",
      "Total to pay: $" + total,
      "Reference: " + id,
      "",
      "To pay by Zelle, send to " +
        ZELLE_EMAIL +
        " (or scan the attached QR code) and put your family name in the memo.",
      placeholderNote,
    ].join("\n");
    const htmlBody = buildHtml(p.members, total, id, placeholderNote, prices, p.membership);
    MailApp.sendEmail({
      to: p.email,
      replyTo: ORG_EMAIL,
      name: "Oikotaan",
      // The reference makes every subject unique. Gmail folds emails with the
      // same subject into one conversation and hides repeated blocks, which
      // hid the Zelle QR from anyone who registered more than once.
      subject: EVENT + ": your family total is $" + total + " (ref " + id + ")",
      body: textBody,
      htmlBody: htmlBody,
      inlineImages: {
        zelleqr: Utilities.newBlob(
          Utilities.base64Decode(QR_PNG_BASE64),
          "image/png",
          "zelle-qr.png",
        ),
      },
    });
    return reply("ok");
  } catch (err) {
    return reply("error");
  } finally {
    lock.releaseLock();
  }
}

function reply(s) {
  return ContentService.createTextOutput(s);
}
