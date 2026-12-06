/**
 * Per-person prices for the family registration form, read from the event's
 * Registration section so a committee member sets them once, in the editor.
 *
 * The form page uses these at build time to show and total prices. The Apps
 * Script reads the same numbers from /register/saraswati-puja-2027/prices.json
 * and recalculates every total itself, so a price that was edited in a browser
 * is never what a family is charged.
 */
import { getEntry } from "astro:content";

export type PriceGroup = "adult" | "child" | "little";
export type Prices = Record<PriceGroup, number>;

const GROUPS: PriceGroup[] = ["adult", "child", "little"];

export async function getRegistrationPrices(): Promise<Prices> {
  const event = await getEntry("events", "saraswati-puja-2027");
  const section = event?.data.sections.find((s) => s.type === "registration");
  const found: Partial<Prices> = {};
  if (section?.type === "registration") {
    for (const t of section.tiers) {
      if (t.group && t.amount !== undefined) found[t.group] = t.amount;
    }
  }
  // A missing price must stop the build. Quietly treating it as free would
  // charge families nothing for a group nobody remembered to price.
  for (const g of GROUPS) {
    if (found[g] === undefined) {
      throw new Error(
        `Saraswati Puja 2027: no price set for the "${g}" group. In the Registration and pricing section, give one price an age group and an amount.`,
      );
    }
  }
  return found as Prices;
}
