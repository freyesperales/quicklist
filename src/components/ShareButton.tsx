"use client";

import { useEffect, useState } from "react";
import { Check, Copy, QrCode, X } from "lucide-react";
import QRCode from "qrcode";

interface Props {
  code: string;
}

export default function ShareButton({ code }: Props) {
  const [copied, setCopied] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setShareUrl(`${window.location.origin}/r/${code}`);
    }
  }, [code]);

  async function copyLink() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // fallback noop
    }
  }

  async function openQr() {
    if (!shareUrl) return;
    if (!qrDataUrl) {
      const data = await QRCode.toDataURL(shareUrl, {
        margin: 1,
        width: 256,
        color: { dark: "#0a0a0a", light: "#ffffff" },
      });
      setQrDataUrl(data);
    }
    setQrOpen(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={copyLink}
        className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-black/70 transition hover:bg-black/5 dark:text-white/70 dark:hover:bg-white/10"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5" />
            Copied
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5" />
            Share link
          </>
        )}
      </button>
      <button
        type="button"
        onClick={openQr}
        className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-black/70 transition hover:bg-black/5 dark:text-white/70 dark:hover:bg-white/10"
        aria-label="Show QR code"
      >
        <QrCode className="h-3.5 w-3.5" />
        QR
      </button>

      {qrOpen && qrDataUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setQrOpen(false)}
          role="dialog"
        >
          <div
            className="relative rounded-2xl bg-white p-6 shadow-xl dark:bg-neutral-900"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setQrOpen(false)}
              className="absolute right-2 top-2 rounded-md p-1 text-black/50 hover:bg-black/5 dark:text-white/50 dark:hover:bg-white/10"
              aria-label="Close QR code"
            >
              <X className="h-4 w-4" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qrDataUrl}
              alt={`QR code for ${shareUrl}`}
              width={256}
              height={256}
              className="rounded-lg"
            />
            <p className="mt-3 text-center font-mono text-sm tracking-widest">
              {code}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
