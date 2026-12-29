import { requireAdmin } from "@/lib/admin-session";
import { notFound } from "next/navigation";

const sections: Record<string, { title: string; description: string }> = {
  settings: {
    title: "Settings",
    description: "Pricing, delivery zones, policies, and integrations will be configurable here in a later phase.",
  },
};

export default async function AdminPlaceholderPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  await requireAdmin();
  const { section } = await params;
  const content = sections[section];
  if (!content) notFound();
  return (
    <section className="admin-panel admin-placeholder">
      <p className="eyebrow">Admin workspace</p>
      <h1>{content.title}</h1>
      <p>{content.description}</p>
    </section>
  );
}
