import { describe, expect, it } from "vitest";
import {
  aggregateCustomersFromBookings,
  filterCustomers,
  type BookingCustomerSource,
} from "./admin-customers";

function booking(
  overrides: Partial<BookingCustomerSource> & Pick<BookingCustomerSource, "id" | "email">,
): BookingCustomerSource {
  return {
    reference: `REF-${overrides.id}`,
    customerName: "Ada Ember",
    phone: "(443) 555-0100",
    deliveryAddress: "1 Heat Lane",
    city: "Germantown",
    state: "MD",
    postalCode: "20874",
    checkInAt: new Date("2026-03-01T13:00:00.000Z"),
    createdAt: new Date("2026-02-01T13:00:00.000Z"),
    ...overrides,
  };
}

describe("aggregateCustomersFromBookings", () => {
  it("deduplicates by normalized email and keeps the latest contact fields", () => {
    const customers = aggregateCustomersFromBookings([
      booking({
        id: "older",
        email: "Ada@Example.com",
        customerName: "Ada Old",
        phone: "111",
        postalCode: "20874",
        createdAt: new Date("2026-01-01T12:00:00.000Z"),
        checkInAt: new Date("2026-01-10T13:00:00.000Z"),
      }),
      booking({
        id: "newer",
        email: " ada@example.com ",
        customerName: "Ada New",
        phone: "222",
        deliveryAddress: "9 Steam Ave",
        city: "Gaithersburg",
        postalCode: "20878",
        createdAt: new Date("2026-02-01T12:00:00.000Z"),
        checkInAt: new Date("2026-02-10T13:00:00.000Z"),
      }),
      booking({
        id: "other",
        email: "other@example.com",
        customerName: "Other Guest",
        createdAt: new Date("2026-03-01T12:00:00.000Z"),
      }),
    ]);

    expect(customers).toHaveLength(2);
    expect(customers[0]).toMatchObject({
      email: "other@example.com",
      name: "Other Guest",
      bookingCount: 1,
      lastBookingId: "other",
    });
    expect(customers[1]).toMatchObject({
      email: "ada@example.com",
      name: "Ada New",
      phone: "222",
      deliveryAddress: "9 Steam Ave",
      city: "Gaithersburg",
      postalCode: "20878",
      bookingCount: 2,
      lastBookingId: "newer",
      lastBookingReference: "REF-newer",
    });
  });

  it("skips bookings without an email", () => {
    expect(
      aggregateCustomersFromBookings([
        booking({ id: "blank", email: "   " }),
        booking({ id: "ok", email: "ok@example.com" }),
      ]),
    ).toEqual([
      expect.objectContaining({ email: "ok@example.com", bookingCount: 1 }),
    ]);
  });
});

describe("filterCustomers", () => {
  const customers = aggregateCustomersFromBookings([
    booking({
      id: "1",
      email: "ada@example.com",
      customerName: "Ada Ember",
      city: "Germantown",
      postalCode: "20874",
    }),
    booking({
      id: "2",
      email: "priya@example.com",
      customerName: "Priya Nair",
      phone: "(301) 555-0199",
      city: "Gaithersburg",
      postalCode: "20878",
    }),
  ]);

  it("returns all customers when the query is empty", () => {
    expect(filterCustomers(customers, "  ")).toHaveLength(2);
  });

  it("matches name, email, phone, city, ZIP, and booking reference", () => {
    expect(filterCustomers(customers, "priya")).toHaveLength(1);
    expect(filterCustomers(customers, "20874")[0]?.email).toBe("ada@example.com");
    expect(filterCustomers(customers, "301")[0]?.email).toBe("priya@example.com");
    expect(filterCustomers(customers, "REF-1")[0]?.email).toBe("ada@example.com");
  });
});
