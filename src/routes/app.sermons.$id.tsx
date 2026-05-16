import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/app/sermons/$id")({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: "/app/canal/$slug/$id",
      params: { slug: "pregacoes", id: params.id },
    });
  },
  component: () => null,
});
