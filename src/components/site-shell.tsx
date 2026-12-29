"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { InstagramHandleLink, InstagramHeaderLink } from "@/components/instagram-icon";
import { PUBLIC_PHONE, SERVICE_AREA_COPY, SERVICE_AREA_PATH } from "@/lib/site-contact";

const navigation = [
  ["Sauna", "/sauna"],
  ["Pricing", "/pricing"],
  ["Service area", SERVICE_AREA_PATH],
  ["FAQ", "/faq"],
  ["Contact", "/contact"],
];

export function Logo() {
  return (
    <Link className="logo" href="/" aria-label="Ember Sauna Co. home">
      <Image className="logo-mark" src="/images/logo.webp" alt="" width={638} height={640} sizes="76px" />
    </Link>
  );
}

export function Header({ showLogo = true }: { showLogo?: boolean }) {
  const [open, setOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  const closeMenu = useCallback(() => {
    setOpen(false);
    menuButtonRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenu();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, closeMenu]);

  return (
    <header className="site-header">
      <div className="container header-inner">
        {showLogo ? <Logo /> : <Link className="logo" href="/" aria-label="Ember Sauna Co. home" />}
        <div className="header-actions">
          <InstagramHeaderLink className="header-instagram" />
          <a className="button button-small button-call header-call" href={PUBLIC_PHONE.href}>
            Call
          </a>
          <button
            ref={menuButtonRef}
            className="menu-button"
            type="button"
            aria-expanded={open}
            aria-controls="primary-navigation"
            onClick={() => setOpen((prev) => !prev)}
          >
            <span className="sr-only">Toggle navigation</span>
            <span aria-hidden="true">☰</span>
          </button>
        </div>
        {open ? (
          <div
            className="nav-backdrop"
            aria-hidden="true"
            onClick={closeMenu}
          />
        ) : null}
        <nav id="primary-navigation" aria-label="Primary" className={open ? "nav open" : "nav"}>
          {navigation.map(([label, href]) => <Link key={href} href={href} onClick={closeMenu}>{label}</Link>)}
          <InstagramHeaderLink onClick={closeMenu} />
          <a className="button button-small button-call" href={PUBLIC_PHONE.href} onClick={closeMenu}>Call</a>
          <Link className="button button-small" href="/book" onClick={closeMenu}>Book now</Link>
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div>
          <Logo />
          <p>{SERVICE_AREA_COPY}</p>
        </div>
        <nav aria-label="Footer">
          {navigation.map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}
          <Link href="/sauna-rental-montgomery-county">Montgomery County</Link>
          <Link href="/sauna-rental-events">Events</Link>
          <InstagramHandleLink />
          <Link href="/privacy">Privacy policy</Link>
        </nav>
        <div>
          <p className="eyebrow">Flexible check-in</p>
          <p>Any time from 8:00 AM–10:00 PM</p>
          <p>
            <Link href="/book">Book online anytime</Link>
          </p>
          <p>
            <a href={PUBLIC_PHONE.href}>{PUBLIC_PHONE.display}</a>
          </p>
        </div>
      </div>
    </footer>
  );
}