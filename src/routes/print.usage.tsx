import { createFileRoute, useSearch } from "@tanstack/react-router";
import { z } from "zod";
import { useStore } from "@/lib/store";
import { PrintPage, PrintHeader } from "@/components/print-page";
import { fmtNum } from "@/lib/calc";

const searchSchema = z.object({ days: z.number().optional() });

export const Route = createFileRoute("/print/usage")({
  head: () => ({ meta: [{ title: "Material Usage Report — Foam Guru" }, { name: "robots", content: "noindex" }] }),
  validateSearch: (s) => searchSchema.parse(s),
  component: UsagePrint,
});

function UsagePrint() {
  const { days = 30 } = useSearch({ from: "/print/usage" });
  const { state } = useStore();
  const cutoff = Date.now() - days * 86400_000;
  const jobs = state.jobs.filter((j) => new Date(j.scheduledFor).getTime() >= cutoff && j.status === "completed");
  const totalBfTarget = jobs.reduce((a, j) => a + j.targetBoardFeet, 0);
  const totalBfInstalled = jobs.reduce((a, j) => a + (j.boardFeetInstalled ?? j.targetBoardFeet), 0);
  const totalGal = jobs.reduce((a, j) => a + (j.gallonsUsed ?? 0), 0);
  const yieldBfPerSet = totalGal > 0 ? (totalBfInstalled / (totalGal / 110)) : 0;

  return (
    <PrintPage title={`Material Usage — Last ${days} days`}>
      <PrintHeader
        company={state.company}
        subtitle="Material Usage Report"
        meta={<><div>Window: last {days} days</div><div>{new Date().toLocaleDateString()}</div></>}
      />

      <section className="mt-5 grid grid-cols-4 gap-3 text-sm">
        <Stat label="Jobs completed" value={fmtNum(jobs.length)} />
        <Stat label="Board feet targeted" value={fmtNum(totalBfTarget)} />
        <Stat label="Board feet installed" value={fmtNum(totalBfInstalled)} />
        <Stat label="Yield bf/set" value={fmtNum(yieldBfPerSet)} />
      </section>

      <section className="mt-6">
        <div className="text-[10px] uppercase tracking-wider text-neutral-500 mb-1">Per-job detail</div>
        <table className="w-full text-xs border border-neutral-300">
          <thead className="bg-neutral-100">
            <tr>
              <th className="px-2 py-1.5 text-left">Job</th>
              <th className="px-2 py-1.5 text-left">Date</th>
              <th className="px-2 py-1.5 text-left">Product</th>
              <th className="px-2 py-1.5 text-right">Target bf</th>
              <th className="px-2 py-1.5 text-right">Installed bf</th>
              <th className="px-2 py-1.5 text-right">Gallons</th>
              <th className="px-2 py-1.5 text-right">Yield %</th>
            </tr>
          </thead>
          <tbody>
            {jobs.map((j) => {
              const product = state.products.find((p) => p.id === j.productId);
              const installed = j.boardFeetInstalled ?? j.targetBoardFeet;
              const yp = j.yieldPct ?? Math.round((installed / j.targetBoardFeet) * 100);
              return (
                <tr key={j.id} className="border-t border-neutral-200">
                  <td className="px-2 py-1.5 font-semibold">{j.code}</td>
                  <td className="px-2 py-1.5">{new Date(j.scheduledFor).toLocaleDateString()}</td>
                  <td className="px-2 py-1.5">{product?.name ?? "—"}</td>
                  <td className="px-2 py-1.5 text-right">{fmtNum(j.targetBoardFeet)}</td>
                  <td className="px-2 py-1.5 text-right">{fmtNum(installed)}</td>
                  <td className="px-2 py-1.5 text-right">{fmtNum(j.gallonsUsed ?? 0)}</td>
                  <td className="px-2 py-1.5 text-right">{yp}%</td>
                </tr>
              );
            })}
            {jobs.length === 0 && <tr><td colSpan={7} className="px-2 py-4 text-center text-neutral-500">No completed jobs in window.</td></tr>}
          </tbody>
        </table>
      </section>
    </PrintPage>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-neutral-300 rounded p-2">
      <div className="text-[10px] uppercase tracking-wider text-neutral-500">{label}</div>
      <div className="text-lg font-black">{value}</div>
    </div>
  );
}
