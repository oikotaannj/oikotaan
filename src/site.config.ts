/**
 * Every piece of organisation-specific text and every external link lives here.
 *
 * This file exists so that renaming the organisation, swapping the Zeffy page or
 * pointing at a different Google Calendar is a single edit instead of a hunt
 * through twenty templates. If you find yourself hardcoding an org name or a URL
 * inside a component, put it here instead.
 */
export const site = {
  name: "Oikotaan",
  shortName: "Oikotaan",
  nameBengali: "ঐকতান",
  tagline: "Building community and celebrating Bengali culture in New Jersey.",
  description:
    "A volunteer-run 501(c)(3) nonprofit rooted in Bengali culture and open to the whole community, bringing New Jersey families together through cultural programs, language classes and community service.",

  email: "oikotaanassociationofusa@gmail.com",

  /**
   * The contact form posts to Netlify Forms, which only handles a form once
   * someone has turned on Forms > Enable form detection in the Netlify UI and
   * the site has been redeployed so the detection pass runs. Until then every
   * submission returns 404: the sender sees an error page and nothing is
   * stored or emailed, which is worse than offering no form at all.
   *
   * Netlify Forms exists only on Netlify. If hosting moves to Cloudflare Pages
   * (docs/CLOUDFLARE_PAGES_MOVE.md) this form must be replaced before it is
   * enabled, for example by posting to an Apps Script as registration does.
   *
   * This is unrelated to the zeffy flags below. Enabling Zeffy does not enable
   * this, and vice versa. Turn it on once a test submission reaches the inbox.
   */
  contactFormEnabled: false,

  town: "6 Matthew Road, Hillsborough, NJ 08844",

  /**
   * Legal identity, straight from the Certificate of Formation, the IRS EIN
   * letter (CP 575 E) and the 501(c)(3) determination letter, all dated
   * November 2025. This is what Google/Goodstack and similar nonprofit
   * verifiers check the site against, so it lives here — a code change and a
   * PR review — rather than in the CMS, where a typo would be one save away.
   */
  legalName: "Oikotaan Association of USA",
  ein: "41-2452692",
  incorporated: {
    state: "New Jersey",
    date: "2025-11-06",
  },
  taxExempt: {
    section: "501(c)(3)",
    publicCharityStatus: "509(a)(2)",
    effectiveDate: "2025-11-06",
  },

  social: {
    facebook: "https://www.facebook.com/people/Oikotaan-NJ/61583657484226/",
    instagram: "https://instagram.com/",
    youtube: "",
  },

  /**
   * Zeffy hosted pages. Zeffy passes on no platform or card fees, so a $100
   * donation arrives as $100; it funds itself with an optional contribution the
   * donor can set to zero at checkout. Paste the hosted page URLs from the Zeffy
   * dashboard here once the 501(c)(3) verification clears.
   */
  zeffy: {
    /**
     * The Donate button is hidden until the Zeffy integration is live. The URLs
     * below are still the placeholder https://www.zeffy.com/, which is Zeffy's
     * own marketing homepage, so the button asked people for money and then
     * sent them somewhere that could not take it.
     *
     * Flip this to true once donateUrl points at the real hosted page. Nothing
     * else needs changing: the header reads this flag.
     */
    donateEnabled: false,

    donateUrl: "https://www.zeffy.com/",
    /**
     * Same story as donateEnabled: membershipUrl is still the placeholder, so
     * the button invited people to join and then dropped them on Zeffy's
     * marketing homepage. Flip to true when the URL below is a real page.
     */
    membershipEnabled: false,

    membershipUrl: "https://www.zeffy.com/",
  },

  /**
   * Public Google Calendar ID, from Calendar settings -> Integrate calendar.
   * The calendar must be set to "Make available to public" or the embed renders
   * an empty box with no error.
   */
  googleCalendarId: "en.usa#holiday@group.v.calendar.google.com",
  timeZone: "America/New_York",
} as const;

export const nav = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about/" },
  { label: "Events", href: "/events/" },
  { label: "Impact", href: "/impact/" },
] as const;
