"use client";

export function StatusActionForm({
  action,
  label,
  destructive = false,
  confirmMessage = "Cancel this booking? This action is recorded in the audit log.",
}: {
  action: () => Promise<void>;
  label: string;
  destructive?: boolean;
  confirmMessage?: string;
}) {
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (destructive && !window.confirm(confirmMessage)) {
          event.preventDefault();
        }
      }}
    >
      <button className={destructive ? "button button-outline admin-danger" : "button"} type="submit">{label}</button>
    </form>
  );
}
