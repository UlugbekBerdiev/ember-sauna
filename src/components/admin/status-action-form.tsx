"use client";

export function StatusActionForm({
  action,
  label,
  destructive = false,
  confirmMessage = "Cancel this booking? This action is recorded in the audit log.",
  requireConfirm = false,
}: {
  action: (() => Promise<void>) | ((formData: FormData) => Promise<void>);
  label: string;
  destructive?: boolean;
  confirmMessage?: string;
  /** When true (or when destructive), show a browser confirm before submit. */
  requireConfirm?: boolean;
}) {
  return (
    <form
      action={async (formData) => {
        await action(formData);
      }}
      onSubmit={(event) => {
        if ((destructive || requireConfirm) && !window.confirm(confirmMessage)) {
          event.preventDefault();
        }
      }}
    >
      <button className={destructive ? "button button-outline admin-danger" : "button"} type="submit">{label}</button>
    </form>
  );
}
