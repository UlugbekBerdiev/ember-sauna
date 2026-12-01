"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

export type BookingDetails = {
  dates: string[];
  checkInTime: string;
  checkOutTime: string;
  checkInAt: string;
  checkOutAt: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  addressLabel: string;
  unit: string;
  city: string;
  state: string;
  zip: string;
  placeId: string;
  notes: string;
};

const initialDetails: BookingDetails = {
  dates: [],
  checkInTime: "",
  checkOutTime: "",
  checkInAt: "",
  checkOutAt: "",
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  address: "",
  addressLabel: "",
  unit: "",
  city: "",
  state: "",
  zip: "",
  placeId: "",
  notes: "",
};

type BookingContextValue = {
  booking: BookingDetails;
  setBooking: (booking: BookingDetails) => void;
  updateBooking: (patch: Partial<BookingDetails>) => void;
};

const BookingContext = createContext<BookingContextValue | null>(null);

export function BookingProvider({ children }: { children: React.ReactNode }) {
  const [booking, setBooking] = useState(initialDetails);
  const [storageReady, setStorageReady] = useState(false);

  useEffect(() => {
    let stored: Partial<BookingDetails> | null = null;
    try {
      const raw = sessionStorage.getItem("ember-booking");
      stored = raw ? JSON.parse(raw) : null;
    } catch {
      sessionStorage.removeItem("ember-booking");
    }
    const timer = window.setTimeout(() => {
      if (stored) setBooking({ ...initialDetails, ...stored });
      setStorageReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!storageReady) return;
    if (booking.zip || booking.dates.length || booking.email) {
      sessionStorage.setItem("ember-booking", JSON.stringify(booking));
    } else {
      sessionStorage.removeItem("ember-booking");
    }
  }, [booking, storageReady]);

  const value = useMemo(
    () => ({
      booking,
      setBooking,
      updateBooking: (patch: Partial<BookingDetails>) =>
        setBooking((current) => ({ ...current, ...patch })),
    }),
    [booking],
  );

  return <BookingContext.Provider value={value}>{children}</BookingContext.Provider>;
}

export function useBooking() {
  const context = useContext(BookingContext);
  if (!context) throw new Error("useBooking must be used within BookingProvider");
  return context;
}
