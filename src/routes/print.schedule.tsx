import { createFileRoute, useSearch } from "@tanstack/react-router";
import { z } from "zod";
import { useStore } from "@/lib/store";
import { PrintPage, PrintHeader } from "@/components/print-page";

const searchSchema = z.object({ days: z.number().optional() });

export const Route = createFileRoute("/print/schedule")({
  head: () => ({ meta: [{ title: "Schedule — Foam Guru" }, { name: "robots", content: "noindex" }] }),
  validateSearch: (s) => searchSchema.parse(s),
  component: SchedulePrint,
});

function SchedulePrint() {
  const { days = 14 } = useSearch({ from: "/print/schedule" });
  const { state } = useStore();
  const now = Date.now();
  const cutoff = now + days * 86400_000;
  const jobs = state.jobs
    .filter((j) => {
      const t = new Date(j.scheduledFor).getTime();
      return t >= now - 86400_000 && t <= cutoff;
    })
    .sort((a, b) => new Date(a.scheduledFor).getTime() - new Date(b.scheduledFor).getTime());

  return (
    <PrintPage title={`Schedule — Next ${days} days`}>
      <PrintHeader
        company={state.company}
        subtitle="Job Schedule"
        meta={<><div>Next {days} days</div><div>{new Date().toLocaleDateString()}</div></>}
      />

      <table className="w-full text-xs mt-4 border border-neutral-300">
        <thead className="bg-neutral-100">
          <tr>
            <th className="px-2 py-1.5 text-left">Date / Time</th>
            <th className="px-2 py-1.5 text-left">Job</th>
            <th className="px-2 py-1.5 text-left">Customer</th>
            <th className="px-2 py-1.5 text-left">Site</th>
            <th className="px-2 py-1.5 text-left">Scope</th>
            <th className="px-2 py-1.5 text-left">Crew</th>
            <th className="px-2 py-1.5 text-left">Status</th>
          </tr>
        </thead>
        <tbody>
          {jobs.map((j) => {
            const cust = state.customers.find((c) => c.id === j.customerId);
            const crew = state.crew.filter((c) => j.crewIds.includes(c.id)).map((c) => c.name).join(", ");
            return (
              <tr key={j.id} className="border-t border-neutral-200 align-top">
                <td className="px-2 py-1.5 whitespace-nowrap">{new Date(j.scheduledFor).toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</td>
                <td className="px-2 py-1.5 font-semibold whitespace-nowrap">{j.code}</td>
                <td className="px-2 py-1.5">{cust?.name}</td>
                <td className="px-2 py-1.5">{j.address}<br /><span className="text-neutral-500">{j.city}</span></td>
                <td className="px-2 py-1.5">{j.scope}</td>
                <td className="px-2 py-1.5">{crew || "—"}</td>
                <td className="px-2 py-1.5">{j.status.replace("_", " ")}</td>
              </tr>
            );
          })}
          {jobs.length === 0 && <tr><td colSpan={7} className="px-2 py-4 text-center text-neutral-500">No jobs in window.</td></tr>}
        </tbody>
      </table>
    </PrintPage>
  );
}
