import type { APIRoute } from "astro";
import { getRegistrationPrices } from "../../../lib/prices";

// Read by registration/saraswati-puja-2027-endpoint.gs on every submission.
export const GET: APIRoute = async () =>
  new Response(JSON.stringify(await getRegistrationPrices()), {
    headers: { "Content-Type": "application/json" },
  });
