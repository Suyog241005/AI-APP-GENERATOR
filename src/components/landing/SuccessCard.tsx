"use client";

import { useState } from "react";
import { Copy, Check, ExternalLink } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Result } from "./types";
import JsonViewer from "./JsonViewer";

export default function SuccessCard({ result }: { result: Result }) {
  const [copied, setCopied] = useState(false);

  function copyLink() {
    void navigator.clipboard.writeText(result.previewUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success("Link copied!");
  }

  const pages = result.config.ui.pages;

  return (
    <div className="space-y-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 backdrop-blur">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500/20 text-2xl">
          🚀
        </div>
        <div>
          <p className="font-semibold text-emerald-300">Your app is ready!</p>
          <p className="text-xs text-emerald-400/70">
            {result.config.app.name} • {pages.length} page
            {pages.length !== 1 ? "s" : ""} •{" "}
            {result.config.database.tables.length} table
            {result.config.database.tables.length !== 1 ? "s" : ""}
          </p>
        </div>
      </div>

      {/* App ID */}
      <div className="rounded-lg bg-black/30 px-3 py-2">
        <p className="text-xs text-white/40">App ID</p>
        <p className="font-mono text-xs text-white/80 break-all">{result.id}</p>
      </div>

      {/* Action buttons */}
      <div className="flex gap-2">
        <Link href={result.previewUrl} target="_blank" className="flex-1">
          <Button
            id="open-app-btn"
            className="w-full gap-2 bg-emerald-600 hover:bg-emerald-500 text-white"
          >
            Open App <ExternalLink className="h-3.5 w-3.5" />
          </Button>
        </Link>
        <Button
          id="copy-app-link-btn"
          variant="outline"
          onClick={copyLink}
          className="gap-2 border-white/20 text-white hover:bg-white/10"
        >
          {copied ? (
            <Check className="h-4 w-4 text-emerald-400" />
          ) : (
            <Copy className="h-4 w-4" />
          )}
          {copied ? "Copied!" : "Copy Link"}
        </Button>
      </div>

      {/* Page nav */}
      {pages.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {pages.map((p) => (
            <Link
              key={p.route}
              href={`/${result.id}${p.route}`}
              target="_blank"
            >
              <Badge
                variant="secondary"
                className="cursor-pointer bg-white/10 text-white/70 hover:bg-white/20"
              >
                {p.label ?? p.route}
              </Badge>
            </Link>
          ))}
        </div>
      )}

      {/* JSON viewer */}
      <JsonViewer data={result.config} />
    </div>
  );
}
