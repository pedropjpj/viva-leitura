import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/app/sermons/")({
  beforeLoad: () => {
    throw redirect({ to: "/app/canal/$slug", params: { slug: "pregacoes" } });
  },
  component: () => null,
});
