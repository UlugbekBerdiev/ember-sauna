"use client";

export function PayLoadingOverlay({ open }: { open: boolean }) {
  if (!open) return null;

  return (
    <div className="pay-loading-overlay" role="status" aria-live="polite" aria-busy="true">
      <div className="pay-loading-panel">
        {/* eslint-disable-next-line @next/next/no-img-element -- animated GIF loader asset */}
        <img
          className="pay-loading-gif"
          src="/pay-loading-sauna.gif"
          alt=""
          width={445}
          height={380}
        />
        <p className="pay-loading-copy">Confirming your payment</p>
      </div>
    </div>
  );
}
