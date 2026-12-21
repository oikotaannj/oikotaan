import { defineCollection } from "astro:content";
// Astro 6 bundled Zod 4 and deprecated re-exporting z from astro:content.
import { z } from "astro/zod";
import { glob } from "astro/loaders";

// Sveltia serializes an optional field that an editor clears as an empty
// string. Normalize that UI representation to `undefined` so a blank date or
// URL behaves exactly like an omitted optional field on every future save.
const emptyToUndefined = (value: unknown) => (value === "" || value == null ? undefined : value);
const optionalDate = z.preprocess(emptyToUndefined, z.coerce.date().optional());
// A full web address, or a path on this site such as /register/some-event/.
const optionalUrl = z.preprocess(
  emptyToUndefined,
  z.union([z.url(), z.string().regex(/^\/(?!\/)\S*$/)]).optional(),
);

/**
 * The events collection is the site's content database. Each Markdown file in
 * src/content/events/ is one event, and the schema below is checked at build
 * time: a missing date or a typo in a field name fails `npm run build` with a
 * readable message instead of shipping a broken page.
 *
 * This is also what the CMS at /admin reads to draw its form, so adding a field
 * here means adding it to public/admin/config.yml as well.
 */
/** Reusable event-page building blocks. Editors add only the sections they
 * need and drag them into order; the presence of a block is what makes it
 * visible, so there is no second layer of "enabled" switches to manage. */
// Every section and every row inside one can be hidden. The block stays in the
// file and on the form; the published page leaves it out (see src/lib/visibility.ts).
const hide = {
  hidden: z.boolean().default(false),
};

const scheduleItem = z.object({
  ...hide,
  time: z.string(),
  title: z.string(),
  description: z.string().optional(),
});

const menuItem = z.object({
  ...hide,
  name: z.string(),
  note: z.string().optional(),
  // Shown as a marker next to the item. Bengali menus are mostly vegetarian
  // with a few exceptions, so flagging the exceptions is the useful direction.
  nonVeg: z.boolean().default(false),
});

const programItem = z.object({
  ...hide,
  time: z.string().optional(),
  title: z.string(),
  performer: z.string().optional(),
  description: z.string().optional(),
  image: z.string().optional(),
  imageAlt: z.string().optional(),
});

const eventSection = z.discriminatedUnion("type", [
  z.object({
    ...hide,
    type: z.literal("story"),
    hideHeading: z.boolean().default(false),
    hideImage: z.boolean().default(false),
    eyebrow: z.string().default("Our story"),
    hideEyebrow: z.boolean().default(false),
    heading: z.string(),
    body: z.string(),
    image: z.string().optional(),
    imageAlt: z.string().optional(),
  }),
  z.object({
    ...hide,
    type: z.literal("highlights"),
    hideHeading: z.boolean().default(false),
    hideIntro: z.boolean().default(false),
    heading: z.string().default("What to expect"),
    intro: z.string().optional(),
    items: z.array(
      z.object({
        ...hide,
        kicker: z.string().optional(),
        title: z.string(),
        description: z.string().optional(),
        image: z.string().optional(),
        imageAlt: z.string().optional(),
      }),
    ),
  }),
  z.object({
    ...hide,
    type: z.literal("schedule"),
    hideHeading: z.boolean().default(false),
    hideIntro: z.boolean().default(false),
    heading: z.string().default("Schedule"),
    note: z.string().optional(),
    days: z
      .array(
        z.object({
          ...hide,
          label: z.string(),
          note: z.string().optional(),
          items: z.array(scheduleItem).default([]),
        }),
      )
      .default([]),
  }),
  z.object({
    ...hide,
    type: z.literal("programs"),
    hideHeading: z.boolean().default(false),
    hideIntro: z.boolean().default(false),
    heading: z.string().default("Cultural programs"),
    intro: z.string().optional(),
    groups: z
      .array(
        z.object({
          ...hide,
          label: z.string().optional(),
          note: z.string().optional(),
          items: z.array(programItem).default([]),
        }),
      )
      .default([]),
  }),
  z.object({
    ...hide,
    type: z.literal("menu"),
    hideHeading: z.boolean().default(false),
    hideIntro: z.boolean().default(false),
    heading: z.string().default("Food"),
    note: z.string().optional(),
    meals: z
      .array(
        z.object({
          ...hide,
          name: z.string(),
          time: z.string().optional(),
          note: z.string().optional(),
          items: z.array(menuItem).default([]),
        }),
      )
      .default([]),
  }),
  z.object({
    ...hide,
    type: z.literal("registration"),
    hideHeading: z.boolean().default(false),
    hideIntro: z.boolean().default(false),
    hideDeadline: z.boolean().default(false),
    hideButton: z.boolean().default(false),
    hideNote: z.boolean().default(false),
    hideQr: z.boolean().default(false),
    heading: z.string().default("Registration"),
    intro: z.string().optional(),
    deadline: z.string().optional(),
    url: optionalUrl,
    urlLabel: z.string().default("Register"),
    // Optional Zelle block, shown under the prices so registering and paying
    // read as one step.
    paymentHeading: z.string().default("Pay by Zelle"),
    zelleEmail: z.string().optional(),
    qrImage: z.string().optional(),
    qrAlt: z.string().optional(),
    qrCaption: z.string().optional(),
    tiers: z.array(
      z.object({
        ...hide,
        name: z.string(),
        // Free text for tiers nobody registers online ("$60 per family"). Leave
        // it out when `amount` is set and the page shows the amount instead.
        price: z.string().optional(),
        // Dollars charged per person. With `group`, this is what the family
        // registration form and its confirmation email charge, so changing it
        // here changes the price everywhere (see src/lib/prices.ts).
        amount: z.number().min(0).optional(),
        // adult, child and little are per-person prices for non-members.
        // member-family is one flat price for a whole family, and member-single
        // one flat price for one person; they are what members pay.
        group: z.enum(["adult", "child", "little", "member-family", "member-single"]).optional(),
        unit: z.string().optional(),
        description: z.string().optional(),
        includes: z.array(z.string()).default([]),
        highlight: z.boolean().default(false),
      }),
    ),
    note: z.string().optional(),
  }),
  z.object({
    ...hide,
    type: z.literal("payment"),
    hideHeading: z.boolean().default(false),
    hideIntro: z.boolean().default(false),
    hideNote: z.boolean().default(false),
    hideQr: z.boolean().default(false),
    heading: z.string().default("How to pay"),
    intro: z.string().optional(),
    qrImage: z.string().optional(),
    qrAlt: z.string().optional(),
    qrCaption: z.string().optional(),
    methods: z.array(
      z.object({
        ...hide,
        label: z.string(),
        value: z.string(),
        note: z.string().optional(),
      }),
    ),
    note: z.string().optional(),
  }),
  z.object({
    ...hide,
    type: z.literal("gallery"),
    hideHeading: z.boolean().default(false),
    hideIntro: z.boolean().default(false),
    heading: z.string().default("Gallery"),
    intro: z.string().optional(),
    photos: z.array(z.object({ ...hide, image: z.string(), alt: z.string() })),
  }),
  z.object({
    ...hide,
    type: z.literal("faq"),
    hideHeading: z.boolean().default(false),
    heading: z.string().default("Good to know"),
    items: z.array(
      z.object({
        ...hide,
        question: z.string(),
        answer: z.string(),
      }),
    ),
  }),
]);

const events = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/events" }),
  schema: z.object({
    title: z.string(),
    titleBengali: z.string().optional(),

    // Written as YYYY-MM-DD in the frontmatter. Zod turns it into a real Date,
    // which is what lets the listing page sort and split past from upcoming.
    date: z.coerce.date(),
    endDate: optionalDate,

    // Free text, because "6:00 PM onwards" and "Doors 5:30, program 6:00" are
    // both things the committee actually writes.
    time: z.string().optional(),

    venue: z.string(),
    address: z.string().optional(),

    summary: z.string().max(200),

    // A Cloudinary URL, picked through the CMS's image field rather than a
    // file committed to this repo. See public/admin/config.yml.
    image: z.string().optional(),
    imageAlt: z.string().optional(),

    // Zeffy ticket or registration page for this specific event.
    ticketUrl: optionalUrl,

    // Pins the event to the top of the homepage.
    featured: z.boolean().default(false),

    // Set to true to keep a half-written event out of the build.
    draft: z.boolean().default(false),

    // Parts of the top of the event page that are switched off.
    hide: z
      .object({
        titleBengali: z.boolean().default(false),
        summary: z.boolean().default(false),
        time: z.boolean().default(false),
        venue: z.boolean().default(false),
        address: z.boolean().default(false),
        image: z.boolean().default(false),
      })
      .optional(),

    sections: z.array(eventSection).default([]),
  }),
});

/**
 * The homepage's editable content: everything a committee member should be
 * able to change without a pull request. Structural stuff — nav links, the
 * contact form's fields, org-wide settings like email and social links —
 * stays in src/site.config.ts, since that isn't page content, it's identity.
 *
 * src/content/home.yaml is a singleton: one file, glob-loaded the same way
 * events are, so its id is the filename ("home") and its data is the file's
 * content verbatim. That matters because the CMS (public/admin/config.yml)
 * reads and writes that file as a plain object matching the fields below —
 * an extra wrapping key here would round-trip fine in Astro but show up as
 * an empty form in the CMS, since it writes to the top level directly.
 */
const home = defineCollection({
  loader: glob({ pattern: "home.yaml", base: "./src/content" }),
  schema: z.object({
    hero: z.object({
      kicker: z.string(),
      heading: z.string(),
      description: z.string(),
      image: z.string(),
      imageAlt: z.string(),
    }),

    // One icon per program pillar, picked from a small fixed set drawn in
    // index.astro. Adding a new icon choice means adding it there too.
    programs: z.array(
      z.object({
        icon: z.enum(["flame", "book", "heart"]),
        title: z.string(),
        description: z.string(),
        ...hide,
      }),
    ),

    gallery: z.array(
      z.object({
        image: z.string(),
        alt: z.string(),
        ...hide,
      }),
    ),

    contact: z.object({
      heading: z.string(),
      body: z.string(),
    }),
    headings: z.object({
      eyebrow: z.string().default(""),
      primaryButton: z.string().default(""),
      secondaryButton: z.string().default(""),
      nextGathering: z.string().default(""),
      programsEyebrow: z.string().default(""),
      programsHeading: z.string().default(""),
      eventsEyebrow: z.string().default(""),
      eventsHeading: z.string().default(""),
      eventsLink: z.string().default(""),
      galleryEyebrow: z.string().default(""),
      galleryHeading: z.string().default(""),
      galleryIntro: z.string().default(""),
    }),
    hide: z.object({
      eyebrow: z.boolean().default(false),
      kicker: z.boolean().default(false),
      description: z.boolean().default(false),
      primaryButton: z.boolean().default(false),
      secondaryButton: z.boolean().default(false),
      image: z.boolean().default(false),
      featured: z.boolean().default(false),
      programsTitle: z.boolean().default(false),
      programs: z.boolean().default(false),
      eventsTitle: z.boolean().default(false),
      events: z.boolean().default(false),
      galleryTitle: z.boolean().default(false),
      gallery: z.boolean().default(false),
      contact: z.boolean().default(false),
    }),
  }),
});

/**
 * The About page's editable prose: the mission statement committee members
 * may want to revise over time. Legal facts that must stay in lockstep with
 * the state and IRS filings — legal name, EIN, incorporation date, tax-exempt
 * status — live in src/site.config.ts instead, so they change through a PR
 * rather than a CMS save. See that file for why.
 *
 * Same singleton pattern as `home`: one file, glob-loaded, id is "about".
 */
const about = defineCollection({
  loader: glob({ pattern: "about.yaml", base: "./src/content" }),
  schema: z.object({
    mission: z.object({
      heading: z.string(),
      body: z.string(),
    }),
    headings: z.object({
      eyebrow: z.string().default(""),
      title: z.string().default(""),
      statusHeading: z.string().default(""),
      question: z.string().default(""),
    }),
    hide: z.object({
      eyebrow: z.boolean().default(false),
      mission: z.boolean().default(false),
      status: z.boolean().default(false),
      contact: z.boolean().default(false),
    }),
  }),
});

/**
 * Community Impact: things the organisation did — food drives, mutual aid,
 * volunteering — as distinct from events, which are things people attend.
 * There is no venue and no single date people show up to, so unlike events
 * this has no upcoming/past split: it is a reverse-chronological record of
 * completed activity, useful on its own and as evidence of real activity for
 * things like Google for Nonprofits verification.
 *
 * date/endDate reuse the same range as events (e.g. a half-year food drive
 * runs 2026-01-01 to 2026-06-30) so formatDateRange in lib/dates.ts already
 * handles it without change.
 */
const impact = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/impact" }),
  schema: z.object({
    title: z.string(),
    titleBengali: z.string().optional(),

    date: z.coerce.date(),
    endDate: optionalDate,

    summary: z.string().max(200),

    // Credit a partner organisation, e.g. "Community FoodBank of New Jersey".
    partner: z.string().optional(),

    // A Cloudinary URL, same as event images — see public/admin/config.yml.
    image: z.string().optional(),
    imageAlt: z.string().optional(),

    // Supporting photos shown in a grid below the banner, same shape as
    // home.yaml's gallery. Each keeps its own alt text rather than being
    // flattened into one collage image, which would lose that and need
    // regenerating by hand every time a photo changes.
    gallery: z
      .array(
        z.object({
          image: z.string(),
          alt: z.string(),
          ...hide,
        }),
      )
      .optional(),

    // Set to true to keep a half-written entry out of the build.
    draft: z.boolean().default(false),
  }),
});

/** The words around the Community Impact entries. One file, like `home`. */
const impactPage = defineCollection({
  loader: glob({ pattern: "impact-page.yaml", base: "./src/content" }),
  schema: z.object({
    headings: z.object({
      eyebrow: z.string().default(""),
      title: z.string().default(""),
      intro: z.string().default(""),
    }),
    hide: z.object({
      eyebrow: z.boolean().default(false),
      intro: z.boolean().default(false),
    }),
  }),
});

export const collections = { events, home, about, impact, impactPage };
