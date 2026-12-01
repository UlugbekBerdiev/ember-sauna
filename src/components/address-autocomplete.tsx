"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import type { AddressSuggestion, StructuredAddress } from "@/lib/places-types";

type SelectedAddress = Pick<StructuredAddress, "placeId" | "label" | "address" | "city" | "state" | "zip">;

type AddressAutocompleteProps = {
  zip: string;
  value: SelectedAddress | null;
  onSelect: (address: SelectedAddress) => void;
  onClear: () => void;
  error?: string;
};

function newSessionToken() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `sess_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

export function AddressAutocomplete({
  zip,
  value,
  onSelect,
  onClear,
  error,
}: AddressAutocompleteProps) {
  const listId = useId();
  const inputId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const sessionToken = useRef(newSessionToken());
  const [draft, setDraft] = useState(value?.label ?? "");
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [lookupError, setLookupError] = useState("");
  const selected = Boolean(value?.placeId);
  const query = selected ? (value?.label ?? draft) : draft;

  useEffect(() => {
    if (selected) return;

    const trimmed = draft.trim();
    if (trimmed.length < 3) return;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setPending(true);
      setLookupError("");
      try {
        const params = new URLSearchParams({
          q: trimmed,
          sessionToken: sessionToken.current,
          zip,
        });
        const response = await fetch(`/api/address/autocomplete?${params}`, {
          signal: controller.signal,
        });
        const payload = await response.json().catch(() => ({})) as {
          suggestions?: AddressSuggestion[];
          message?: string;
        };
        if (!response.ok) {
          throw new Error(payload.message || "Address suggestions are unavailable.");
        }
        setSuggestions(payload.suggestions ?? []);
        setOpen(true);
        setActiveIndex(-1);
      } catch (err) {
        if (controller.signal.aborted) return;
        setSuggestions([]);
        setLookupError(err instanceof Error ? err.message : "Address suggestions are unavailable.");
      } finally {
        if (!controller.signal.aborted) setPending(false);
      }
    }, 250);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [draft, selected, zip]);

  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  async function chooseSuggestion(suggestion: AddressSuggestion) {
    setPending(true);
    setLookupError("");
    try {
      const params = new URLSearchParams({
        placeId: suggestion.placeId,
        sessionToken: sessionToken.current,
        zip,
      });
      const response = await fetch(`/api/address/details?${params}`);
      const payload = await response.json().catch(() => ({})) as {
        address?: StructuredAddress;
        message?: string;
      };
      if (!response.ok || !payload.address) {
        throw new Error(payload.message || "That address could not be verified.");
      }
      onSelect({
        placeId: payload.address.placeId,
        label: payload.address.label,
        address: payload.address.address,
        city: payload.address.city,
        state: payload.address.state,
        zip: payload.address.zip,
      });
      setDraft(payload.address.label);
      setSuggestions([]);
      setOpen(false);
      sessionToken.current = newSessionToken();
    } catch (err) {
      onClear();
      setLookupError(err instanceof Error ? err.message : "That address could not be verified.");
    } finally {
      setPending(false);
    }
  }

  function handleInputChange(next: string) {
    setDraft(next);
    if (selected) onClear();
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!open || selected || suggestions.length === 0) {
      if (event.key === "Escape") setOpen(false);
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => (index + 1) % suggestions.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => (index <= 0 ? suggestions.length - 1 : index - 1));
    } else if (event.key === "Enter" && activeIndex >= 0) {
      event.preventDefault();
      void chooseSuggestion(suggestions[activeIndex]);
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  }

  const shownError = error || (draft.trim().length >= 3 ? lookupError : "");
  const showList = open && !selected && draft.trim().length >= 3 && suggestions.length > 0;

  return (
    <div className="field address-autocomplete" ref={rootRef}>
      <label htmlFor={inputId}>Delivery address</label>
      <div className="address-autocomplete-control">
        <input
          className="input"
          id={inputId}
          name="address-search"
          type="text"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
          autoComplete="off"
          placeholder="Start typing your street address"
          value={query}
          onChange={(event) => handleInputChange(event.target.value)}
          onFocus={() => {
            if (!selected && suggestions.length > 0) setOpen(true);
          }}
          onKeyDown={onKeyDown}
          required
        />
        {pending && <span className="address-autocomplete-status" aria-live="polite">Searching…</span>}
        {selected && !pending && (
          <span className="address-autocomplete-status address-autocomplete-selected" aria-live="polite">
            Address selected
          </span>
        )}
        {showList && (
          <ul className="address-autocomplete-list" id={listId} role="listbox">
            {suggestions.map((suggestion, index) => (
              <li key={suggestion.placeId} role="presentation">
                <button
                  type="button"
                  id={`${listId}-${index}`}
                  role="option"
                  aria-selected={index === activeIndex}
                  className={index === activeIndex ? "active" : undefined}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => void chooseSuggestion(suggestion)}
                >
                  {suggestion.label}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="placeholder-note">
        Pick an address from the suggestions. Typed addresses that are not selected cannot be used.
      </p>
      {shownError && <p className="field-error" role="alert">{shownError}</p>}
    </div>
  );
}
