import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/app/canal/$slug")({
  component: () => <Outlet />,
});
