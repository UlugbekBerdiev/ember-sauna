"use client";

export const SAUNA_LOADER_MS = 3000;

export function waitForMs(ms: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

export function SaunaLoadingOverlay({
  open,
  message,
}: {
  open: boolean;
  message: string;
}) {
  if (!open) return null;

  return (
    <div className="sauna-loading-overlay" role="status" aria-live="polite" aria-busy="true">
      <div className="sauna-loading-panel">
        {/* eslint-disable-next-line @next/next/no-img-element -- animated GIF loader asset */}
        <img
          className="sauna-loading-gif"
          src="/pay-loading-sauna.gif"
          alt=""
          width={445}
          height={380}
        />
        <p className="sauna-loading-copy">{message}</p>
      </div>
    </div>
  );
}
