import { requireAdmin } from "@/lib/admin-session";
import Link from "next/link";
import { prisma } from "@/lib/db";
import {
  aggregateCustomersFromBookings,
  filterCustomers,
} from "@/lib/admin-customers";
import { formatAdminDate, formatAdminDateTime } from "@/components/admin/admin-ui";

export const metadata = { title: "Customers" };

export default async function AdminCustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requireAdmin();
  const query = (await searchParams).q?.trim() ?? "";
  const bookings = await prisma.booking.findMany({
    select: {
      id: true,
      reference: true,
      customerName: true,
      email: true,
      phone: true,
      deliveryAddress: true,
      city: true,
      state: true,
      postalCode: true,
      checkInAt: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });
  const customers = filterCustomers(aggregateCustomersFromBookings(bookings), query);

  return (
    <>
      <div className="admin-page-heading">
        <div>
          <p className="eyebrow">Operations</p>
          <h1>Customers</h1>
        </div>
        <span>
          {customers.length} {customers.length === 1 ? "customer" : "customers"}
        </span>
      </div>

      <form className="admin-search" action="/admin/customers" method="get" role="search">
        <label className="sr-only" htmlFor="customer-search">
          Search customers
        </label>
        <input
          id="customer-search"
          name="q"
          type="search"
          defaultValue={query}
          placeholder="Search name, email, phone, city, ZIP…"
        />
        <button type="submit">Search</button>
        {query ? (
          <Link className="admin-search-clear" href="/admin/customers">
            Clear
          </Link>
        ) : null}
      </form>

      <section className="admin-panel admin-customers">
        {customers.length ? (
          <div className="admin-customer-table" role="table" aria-label="Customers">
            <div className="admin-customer-head" role="row">
              {["Customer", "Contact", "Location", "Bookings", "Last booking"].map((heading) => (
                <span role="columnheader" key={heading}>
                  {heading}
                </span>
              ))}
            </div>
            {customers.map((customer) => (
              <div className="admin-customer-row" role="row" key={customer.email}>
                <div data-label="Customer">
                  <strong>{customer.name}</strong>
                </div>
                <div data-label="Contact">
                  <a href={`mailto:${customer.email}`}>{customer.email}</a>
                  <a href={`tel:${customer.phone.replace(/\D/g, "")}`}>{customer.phone}</a>
                </div>
                <div data-label="Location">
                  <span>
                    {customer.city}, {customer.state} {customer.postalCode}
                  </span>
                  <span>{customer.deliveryAddress}</span>
                </div>
                <div data-label="Bookings">
                  <strong>
                    {customer.bookingCount}{" "}
                    {customer.bookingCount === 1 ? "booking" : "bookings"}
                  </strong>
                </div>
                <div data-label="Last booking">
                  <Link href={`/admin/bookings/${customer.lastBookingId}`}>
                    {customer.lastBookingReference}
                  </Link>
                  <span>
                    Booked {formatAdminDate(customer.lastBookingAt)} · check-in{" "}
                    {formatAdminDateTime(customer.lastCheckInAt)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="admin-empty">
            {query
              ? "No customers match this search."
              : "No customers yet. Guests appear here after their first booking."}
          </p>
        )}
      </section>
    </>
  );
}
