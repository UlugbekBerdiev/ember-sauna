import { INSTAGRAM } from "@/lib/site-contact";

type InstagramIconProps = {
  className?: string;
  title?: string;
};

/** Glyph-only Instagram mark for charcoal/gold Ember UI. */
export function InstagramIcon({ className, title }: InstagramIconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
    >
      {title ? <title>{title}</title> : null}
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

type InstagramHandleLinkProps = {
  className?: string;
  onClick?: () => void;
};

/** Instagram account link with leading icon + handle text. */
export function InstagramHandleLink({ className, onClick }: InstagramHandleLinkProps) {
  return (
    <a
      className={className ? `instagram-handle-link ${className}` : "instagram-handle-link"}
      href={INSTAGRAM.href}
      rel="noopener noreferrer"
      target="_blank"
      onClick={onClick}
    >
      <InstagramIcon className="instagram-icon" />
      <span>{INSTAGRAM.handle}</span>
    </a>
  );
}

/** Icon-only Instagram control for the header Call CTA area. */
export function InstagramHeaderLink({
  className,
  onClick,
}: {
  className?: string;
  onClick?: () => void;
}) {
  return (
    <a
      className={className ? `instagram-header-link ${className}` : "instagram-header-link"}
      href={INSTAGRAM.href}
      rel="noopener noreferrer"
      target="_blank"
      aria-label={`Instagram ${INSTAGRAM.handle}`}
      onClick={onClick}
    >
      <InstagramIcon className="instagram-icon" />
    </a>
  );
}
