import Stripe from "stripe";

/**
 * Creates a Stripe SDK client configured with the Fetch HTTP client
 * so it runs reliably on Cloudflare Workers without Node http/https exceptions.
 */
export function createStripeClient(secretKey: string): Stripe {
  return new Stripe(secretKey, {
    httpClient: Stripe.createFetchHttpClient(),
  });
}
