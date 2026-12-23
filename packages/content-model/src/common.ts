import { z } from 'zod';

// Shared building blocks for section content (docs/07 section 3). Content is plain
// text and structured references. There is no raw HTML and no raw `href`, so a
// customer cannot inject markup or a `javascript:` link into their own site.

/** Version of the content model. A theme declares which versions it can render. */
export const ENGINE_VERSION = 1;

export const text = (max: number) => z.string().trim().min(1).max(max);
/** Optional text. An empty string is treated as absent by every renderer. */
export const optionalText = (max: number) => z.string().trim().max(max).optional();

export const slugSchema = z
  .string()
  .max(64)
  .regex(/^([a-z0-9]+(-[a-z0-9]+)*)?$/, 'Use lower-case letters, numbers and hyphens');

/** Only absolute https URLs are accepted for external links. */
export const httpsUrl = z
  .string()
  .trim()
  .max(2048)
  .refine((value) => {
    try {
      const url = new URL(value);
      return (
        url.protocol === 'https:' && url.hostname.includes('.') && !url.username && !url.password
      );
    } catch {
      return false;
    }
  }, 'Enter a full https:// address');

// Phone, WhatsApp and email targets carry no value of their own: they resolve to the
// business profile, which is the single source of truth for contact details.
export const linkTarget = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('page'), slug: slugSchema }),
  z.object({ kind: z.literal('external'), url: httpsUrl }),
  z.object({ kind: z.literal('phone') }),
  z.object({ kind: z.literal('whatsapp'), message: optionalText(300) }),
  z.object({ kind: z.literal('email') }),
  z.object({ kind: z.literal('form') }),
]);
export type LinkTarget = z.infer<typeof linkTarget>;

export const cta = z.object({ label: text(40), target: linkTarget });
export type Cta = z.infer<typeof cta>;

export const focalPoint = z.object({ x: z.number().min(0).max(1), y: z.number().min(0).max(1) });

/**
 * A reference to an uploaded image. The URL is resolved at render time from the
 * media library, so content never stores a storage path or a third-party URL.
 */
export const imageRef = z
  .object({
    mediaId: z.guid(),
    alt: z.string().trim().max(200).default(''),
    decorative: z.boolean().default(false),
    focal: focalPoint.optional(),
  })
  .refine((image) => image.decorative || image.alt.length > 0, {
    message: 'Describe the image, or mark it as decorative',
    path: ['alt'],
  });
export type ImageRef = z.infer<typeof imageRef>;

export const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
export type Weekday = (typeof WEEKDAYS)[number];

const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use 24-hour HH:MM');
export const hoursRow = z
  .object({
    day: z.enum(WEEKDAYS),
    closed: z.boolean().default(false),
    opens: clock.optional(),
    closes: clock.optional(),
  })
  .refine(
    (row) =>
      row.closed || (row.opens !== undefined && row.closes !== undefined && row.opens < row.closes),
    {
      message: 'Open days need an opening time before the closing time',
    },
  );
export type HoursRow = z.infer<typeof hoursRow>;

export const SOCIAL_PLATFORMS = [
  'facebook',
  'instagram',
  'x',
  'tiktok',
  'youtube',
  'linkedin',
  'whatsapp',
] as const;
export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number];

/** Rich text is a short list of typed blocks, never HTML. */
export const richBlock = z.discriminatedUnion('type', [
  z.object({ type: z.literal('paragraph'), text: text(2000) }),
  z.object({ type: z.literal('heading'), text: text(120) }),
  z.object({
    type: z.literal('list'),
    ordered: z.boolean().default(false),
    items: z.array(text(300)).min(1).max(20),
  }),
]);
export type RichBlock = z.infer<typeof richBlock>;

export const items = <T extends z.ZodType>(schema: T, min: number, max: number) =>
  z.array(schema).min(min).max(max);

/** Where a catalogue-driven section gets its items. */
export const catalogueSource = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('all') }),
  z.object({ kind: z.literal('featured') }),
  z.object({
    kind: z.literal('category'),
    categoryKey: z
      .string()
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
      .max(64),
  }),
]);
export type CatalogueSource = z.infer<typeof catalogueSource>;

/** True for a non-empty string. Renderers use it to treat '' as absent. */
export function hasText(value: string | undefined | null): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}
