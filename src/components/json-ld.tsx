/**
 * Renders Schema.org JSON-LD. "<" is escaped so page text can never close the
 * script tag early (Next.js JSON-LD guidance).
 */
export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
