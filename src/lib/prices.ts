/**
 * Prices for the family registration form, read from the event's Registration
 * section so a committee member sets them once, in the editor.
 *
 * Non-members pay per person by age group (adult, child, little). Members pay
 * one flat price: memberFamily for a whole family of any size, memberSingle for
 * one person.
 *
 * The form page uses these at build time to show and total non-member prices
 * (member amounts are never shown on a page). The Apps
 * Script reads the same numbers from /register/saraswati-puja-2027/prices.json
 * and recalculates every total itself, so a price that was edited in a browser
 * is never what a family is charged.
 */
import { getEntry } from "astro:content";

export type PriceKey = "adult" | "child" | "little" | "memberFamily" | "memberSingle";
export type Prices = Record<PriceKey, number>;

// The editor's `group` value for each price.
const KEY_OF_GROUP = {
  adult: "adult",
  child: "child",
  little: "little",
  "member-family": "memberFamily",
  "member-single": "memberSingle",
} as const satisfies Record<string, PriceKey>;

export async function getRegistrationPrices(): Promise<Prices> {
  const event = await getEntry("events", "saraswati-puja-2027");
  const section = event?.data.sections.find((s) => s.type === "registration");
  const found: Partial<Prices> = {};
  if (section?.type === "registration") {
    for (const t of section.tiers) {
      if (t.group && t.amount !== undefined) found[KEY_OF_GROUP[t.group]] = t.amount;
    }
  }
  // A missing price must stop the build. Quietly treating it as free would
  // charge families nothing for a group nobody remembered to price.
  for (const [group, key] of Object.entries(KEY_OF_GROUP)) {
    if (found[key] === undefined) {
      throw new Error(
        `Saraswati Puja 2027: no price set for the "${group}" group. In the Registration and pricing section, give one price that age group or membership type and an amount.`,
      );
    }
  }
  return found as Prices;
}
