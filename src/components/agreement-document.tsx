import {
  AGREEMENT_FULL_TITLE,
  AGREEMENT_SECTIONS,
  AGREEMENT_VERSION,
  type AgreementSection,
} from "@/lib/customer-agreement";

export function AgreementDocument({
  sections = AGREEMENT_SECTIONS,
  version = AGREEMENT_VERSION,
  title = AGREEMENT_FULL_TITLE,
  compact = false,
}: {
  sections?: AgreementSection[];
  version?: string;
  title?: string;
  compact?: boolean;
}) {
  return (
    <article className={compact ? "agreement-doc agreement-doc-compact" : "agreement-doc"}>
      <header className="agreement-doc-header">
        <p className="eyebrow">Version {version}</p>
        <h2 className="agreement-doc-title">{title}</h2>
      </header>
      {sections.map((section) => (
        <section className="agreement-section" id={section.id} key={section.id}>
          <h3>{section.title}</h3>
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph.slice(0, 48)}>{paragraph}</p>
          ))}
        </section>
      ))}
    </article>
  );
}
