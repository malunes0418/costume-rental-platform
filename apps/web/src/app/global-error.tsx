"use client";

import "./globals.css";

/** Only when the frame around every page breaks, so it can't lean on anything of ours but the colours. */
export default function GlobalError() {
  return (
    <html lang="en">
      <body className="grid min-h-dvh place-content-center gap-5 bg-coral p-6 text-ink">
        <title>SnapCos</title>
        <h1 className="m-0 text-5xl">SnapCos tripped</h1>
        <p className="m-0 text-lg">It&apos;s on our side, not yours. Anything you already saved is safe.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="min-h-[52px] justify-self-start rounded-full border-0 bg-ink px-7 font-bold text-white"
        >
          Try again
        </button>
      </body>
    </html>
  );
}
