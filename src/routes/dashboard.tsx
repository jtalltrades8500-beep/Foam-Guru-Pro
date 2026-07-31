import { createFileRoute } from "@tanstack/react-router";

import { Overview } from "./index";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Overview - Foam Guru" },
      { name: "description", content: "Today's jobs, live yield, revenue, and alerts for your spray foam crew." },
    ],
  }),
  component: Overview,
});
