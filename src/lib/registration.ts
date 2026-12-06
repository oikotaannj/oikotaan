/**
 * Saraswati Puja 2027 family registration settings.
 *
 * `endpoint` is the Google Apps Script web app URL from
 * registration/saraswati-puja-2027-endpoint.gs. Until it is set the form works
 * but only previews: nothing is sent anywhere. Prices are set in the editor, in
 * that script, which recalculates the total itself and ignores the browser's,
 * using the prices published at /register/saraswati-puja-2027/prices.json.
 */
import { site } from "../site.config";

export const registration = {
  // Shown beside the QR code. Keep in step with ZELLE_EMAIL in the script.
  zelleEmail: site.email,
  event: "Saraswati Puja 2027",
  // Zelle QR shown after a successful submission and in the confirmation email.
  // placeholder: true labels it as a test image. Replace the PNG in public/images
  // with the real QR and set this to false, then update the script too.
  zelleQr: {
    src: "/images/zelle-qr-placeholder.png",
    placeholder: true,
  },
  endpoint:
    "https://script.google.com/macros/s/AKfycbxbO-vu31NH2uOvo90GrcBqWObBvDKJRdjhJiV5iBQwqHP4iF9cDoGjGe3yguu_tdGfRQ/exec",
  // True while the prices below are placeholders; shows a notice on the page.
  draftPrices: false,
  // Age groups. Ages are whole years on the day of the event. Prices are not
  // here: they come from the event's Registration section (src/lib/prices.ts).
  bands: [
    { id: "adult", label: "Adult (16 and over)", min: 16, max: 120 },
    { id: "child", label: "Child (6 to 15)", min: 6, max: 15 },
    { id: "little", label: "Child (under 6)", min: 0, max: 5 },
  ],
} as const;
