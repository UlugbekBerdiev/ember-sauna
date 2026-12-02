export type BookingCustomerSource = {
  id: string;
  reference: string;
  customerName: string;
  email: string;
  phone: string;
  deliveryAddress: string;
  city: string;
  state: string;
  postalCode: string;
  checkInAt: Date;
  createdAt: Date;
};

export type AdminCustomer = {
  email: string;
  name: string;
  phone: string;
  deliveryAddress: string;
  city: string;
  state: string;
  postalCode: string;
  bookingCount: number;
  lastBookingId: string;
  lastBookingReference: string;
  lastBookingAt: Date;
  lastCheckInAt: Date;
};

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

/** Collapse bookings into one customer row per email, preferring the latest booking's contact fields. */
export function aggregateCustomersFromBookings(
  bookings: BookingCustomerSource[],
): AdminCustomer[] {
  const byEmail = new Map<string, AdminCustomer & { lastCreatedAt: Date }>();

  for (const booking of bookings) {
    const email = normalizeEmail(booking.email);
    if (!email) continue;

    const existing = byEmail.get(email);
    const createdAt = booking.createdAt;
    if (!existing) {
      byEmail.set(email, {
        email,
        name: booking.customerName,
        phone: booking.phone,
        deliveryAddress: booking.deliveryAddress,
        city: booking.city,
        state: booking.state,
        postalCode: booking.postalCode,
        bookingCount: 1,
        lastBookingId: booking.id,
        lastBookingReference: booking.reference,
        lastBookingAt: createdAt,
        lastCheckInAt: booking.checkInAt,
        lastCreatedAt: createdAt,
      });
      continue;
    }

    existing.bookingCount += 1;
    if (createdAt.getTime() >= existing.lastCreatedAt.getTime()) {
      existing.name = booking.customerName;
      existing.phone = booking.phone;
      existing.deliveryAddress = booking.deliveryAddress;
      existing.city = booking.city;
      existing.state = booking.state;
      existing.postalCode = booking.postalCode;
      existing.lastBookingId = booking.id;
      existing.lastBookingReference = booking.reference;
      existing.lastBookingAt = createdAt;
      existing.lastCheckInAt = booking.checkInAt;
      existing.lastCreatedAt = createdAt;
    }
  }

  return [...byEmail.values()]
    .map(({ lastCreatedAt: _lastCreatedAt, ...customer }) => customer)
    .sort((left, right) => right.lastBookingAt.getTime() - left.lastBookingAt.getTime());
}

export function filterCustomers(customers: AdminCustomer[], query: string) {
  const needle = query.trim().toLowerCase();
  if (!needle) return customers;

  return customers.filter((customer) => {
    const haystack = [
      customer.name,
      customer.email,
      customer.phone,
      customer.deliveryAddress,
      customer.city,
      customer.state,
      customer.postalCode,
      customer.lastBookingReference,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(needle);
  });
}
