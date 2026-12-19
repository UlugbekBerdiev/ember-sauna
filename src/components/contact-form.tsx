"use client";

import { FormEvent, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { trackLead } from "@/lib/tracking";

/**
 * Public Contact form. Optional `?subject=` seeds the message
 * (no public mailto inbox is published on the site).
 */
export function ContactForm() {
  const searchParams = useSearchParams();
  const subject = searchParams.get("subject")?.trim() ?? "";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!subject) return;
    setMessage((current) => (current.trim() ? current : `${subject}\n\n`));
  }, [subject]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setStatus("");
    setError("");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, email, phone, message }),
      });
      const result = await response.json().catch(() => ({})) as { message?: string };
      if (!response.ok) {
        throw new Error(result.message || "Your message could not be sent.");
      }
      setStatus("Thanks — your message was sent. We will get back to you soon.");
      trackLead();
      setName("");
      setEmail("");
      setPhone("");
      setMessage("");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Your message could not be sent.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="form-grid" onSubmit={submit}>
      <div className="field">
        <label htmlFor="name">Name</label>
        <input className="input" id="name" name="name" autoComplete="name" required value={name} onChange={(event) => setName(event.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="email">Email</label>
        <input className="input" id="email" name="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
      </div>
      <div className="field full">
        <label htmlFor="phone">Phone (optional)</label>
        <input className="input" id="phone" name="phone" type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} />
      </div>
      <div className="field full">
        <label htmlFor="message">How can we help?</label>
        <textarea className="input" id="message" name="message" required value={message} onChange={(event) => setMessage(event.target.value)} />
      </div>
      <button className="button full" type="submit" disabled={pending}>
        {pending ? "Sending" : "Send message"}
      </button>
      {status && <p className="status" role="status">{status}</p>}
      {error && <p className="field-error" role="alert">{error}</p>}
    </form>
  );
}
