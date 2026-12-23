import { parseSectionContent, type SectionType } from '@eds/content-model';

// Stress variants of a section's starter content. Each function returns the most extreme version
// that is still valid for the section's schema, so a theme is judged on content a customer could
// really save, not on content the editor would reject.

type Json = unknown;

/**
 * Layout fixtures for sections whose starter content is deliberately empty. The platform never
 * ships invented customer testimonials, so the gate uses a plainly labelled test fixture instead.
 * It is used only to measure layout and is never stored or shown to customers.
 */
export function gateFixture(type: SectionType): Json | undefined {
  if (type === 'testimonials') {
    return {
      heading: 'Quality gate fixture',
      items: [
        {
          quote: 'Layout fixture text for the quality gate. This is not a customer quote.',
          author: 'Gate fixture',
          detail: 'Not shown to customers',
        },
        {
          quote: 'A second fixture entry, used to check how cards sit side by side.',
          author: 'Gate fixture two',
        },
        { quote: 'A third fixture entry.', author: 'Gate fixture three' },
      ],
    };
  }
  return undefined;
}

function mapValues(value: Json, fn: (value: Json) => Json): Json {
  if (Array.isArray(value)) return value.map((item) => mapValues(item, fn));
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, inner]) => [key, mapValues(inner, fn)]),
    );
  }
  return fn(value);
}

function mapArrays(value: Json, fn: (items: Json[]) => Json[]): Json {
  if (Array.isArray(value)) return fn(value.map((item) => mapArrays(item, fn)));
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, inner]) => [key, mapArrays(inner, fn)]),
    );
  }
  return value;
}

const isValid = (type: SectionType, content: Json) => parseSectionContent(type, content).ok;

/** Lengthens prose (strings with spaces) as far as the schema allows. */
export function stretchContent(type: SectionType, content: Json): Json {
  for (const factor of [8, 4, 2]) {
    const candidate = mapValues(content, (value) =>
      typeof value === 'string' && /\s/.test(value)
        ? Array.from({ length: factor }, () => value).join(' ')
        : value,
    );
    if (isValid(type, candidate)) return candidate;
  }
  return content;
}

/** Keeps at most `count` entries of every list. */
export function thinContent(type: SectionType, content: Json, count: number): Json {
  const candidate = mapArrays(content, (items) => items.slice(0, count));
  return isValid(type, candidate) ? candidate : content;
}

/** Repeats the entries of every list up to `count`, as far as the schema allows. */
export function widenContent(type: SectionType, content: Json, count: number): Json {
  for (const size of [count, 24, 12, 8]) {
    const candidate = mapArrays(content, (items) =>
      items.length === 0 || items.length >= size
        ? items
        : Array.from({ length: size }, (_, i) => items[i % items.length]),
    );
    if (isValid(type, candidate)) return candidate;
  }
  return content;
}

/** Removes every image reference. */
export function withoutImages(content: Json): Json {
  const strip = (value: Json): Json => {
    if (Array.isArray(value)) return value.map(strip);
    if (value !== null && typeof value === 'object') {
      return Object.fromEntries(
        Object.entries(value)
          .filter(
            ([, inner]) => !(inner !== null && typeof inner === 'object' && 'mediaId' in inner),
          )
          .map(([key, inner]) => [key, strip(inner)]),
      );
    }
    return value;
  };
  return strip(content);
}
