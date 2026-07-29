import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Printer, Download, Loader2 } from "lucide-react";

/**
 * Print-friendly page wrapper. Renders `children` inside a white paper area
 * with a toolbar (Print / Download PDF) that gets hidden when printing.
 */
export function PrintPage({ title, children }: { title: string; children: React.ReactNode }) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (typeof document !== "undefined") document.title = `${title} — Foam Guru`;
  }, [title]);

  async function onDownloadPdf() {
    if (!sheetRef.current) return;
    setSaving(true);
    try {
      const html2pdf = (await import("html2pdf.js")).default;
      await html2pdf()
        .set({
          margin: 0.4,
          filename: `${title.replace(/\s+/g, "-").toLowerCase()}.pdf`,
          image: { type: "jpeg", quality: 0.95 },
          html2canvas: { scale: 2, useCORS: true, backgroundColor: "#ffffff" },
          jsPDF: { unit: "in", format: "letter", orientation: "portrait" },
        })
        .from(sheetRef.current)
        .save();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-neutral-200 text-neutral-900 py-6 print:bg-white print:py-0">
      <div className="max-w-[8.5in] mx-auto px-4">
        <div className="flex items-center justify-between mb-4 print:hidden">
          <div className="text-sm font-semibold text-neutral-700">{title}</div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => window.print()} className="gap-2">
              <Printer className="h-4 w-4" /> Print
            </Button>
            <Button size="sm" onClick={onDownloadPdf} disabled={saving} className="gap-2">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              PDF
            </Button>
          </div>
        </div>
        <div
          ref={sheetRef}
          className="bg-white text-neutral-900 shadow-lg rounded-sm p-8 print:shadow-none print:p-6"
          style={{ minHeight: "10.5in" }}
        >
          {children}
        </div>
      </div>
      <style>{`@media print {
        @page { size: letter; margin: 0.4in; }
        body { background: white !important; }
      }`}</style>
    </div>
  );
}

export function PrintHeader({ company, subtitle, meta }: {
  company: { legalName: string; dba?: string; street?: string; city?: string; state?: string; zip?: string; phone?: string; email?: string; website?: string; licenseNumber?: string };
  subtitle: string;
  meta?: React.ReactNode;
}) {
  return (
    <header className="flex items-start justify-between pb-4 border-b-2 border-neutral-900">
      <div>
        <div className="text-2xl font-black tracking-tight">{company.dba || company.legalName}</div>
        {company.dba && <div className="text-xs text-neutral-600">{company.legalName}</div>}
        <div className="text-xs text-neutral-700 mt-1 leading-relaxed">
          {[company.street, [company.city, company.state].filter(Boolean).join(", "), company.zip].filter(Boolean).join(" · ")}
          {company.phone && <><br />{company.phone}{company.email ? ` · ${company.email}` : ""}</>}
          {company.website && <><br />{company.website}</>}
          {company.licenseNumber && <><br />License #: {company.licenseNumber}</>}
        </div>
      </div>
      <div className="text-right">
        <div className="text-lg font-bold uppercase tracking-wide">{subtitle}</div>
        {meta && <div className="text-xs text-neutral-700 mt-1">{meta}</div>}
      </div>
    </header>
  );
}
