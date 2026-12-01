import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";

// Prompt carried over from the prototype's parseReceipt().
const PROMPT =
  "Read this restaurant receipt photo and extract its line items. " +
  "unit_price is the price of ONE unit (qty 3 with line total 27 means unit_price 9). " +
  "Leave subtotal, tax, tip, total, discounts and payment lines out of items. " +
  "Priced modifiers (e.g. 'add bacon 2.00') are their own items. " +
  "Use plain numbers with no currency symbols. Use null for subtotal, tax, tip or total if not printed. " +
  "If the photo isn't a readable receipt, return an empty items list.";

const ReceiptSchema = z.object({
  items: z.array(z.object({ name: z.string(), qty: z.number(), unit_price: z.number() })),
  subtotal: z.number().nullable(),
  tax: z.number().nullable(),
  tip: z.number().nullable(),
  total: z.number().nullable(),
});
export type ParsedReceipt = z.infer<typeof ReceiptSchema>;

export const SUPPORTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
type ImageType = (typeof SUPPORTED_IMAGE_TYPES)[number];

export const receiptReadingEnabled = () => !!process.env.ANTHROPIC_API_KEY;

let client: Anthropic | null = null;

/** Returns the parsed receipt, or null if the model couldn't produce one. Throws Anthropic API errors. */
export async function readReceipt(image: Buffer, mediaType: ImageType): Promise<ParsedReceipt | null> {
  client ??= new Anthropic();
  const response = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 16000,
    // Simple extraction: low effort keeps the payer's wait short.
    output_config: { effort: "low", format: zodOutputFormat(ReceiptSchema) },
    // If a safety classifier declines, retry on a fallback model inside the same call.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    messages: [
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: mediaType, data: image.toString("base64") } },
          { type: "text", text: PROMPT },
        ],
      },
    ],
  });
  if (response.stop_reason === "refusal") return null;
  return response.parsed_output ?? null;
}
