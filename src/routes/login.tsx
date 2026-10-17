import { createFileRoute } from "@tanstack/react-router";
import { AuthForm } from "@/components/site/AuthForm";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Log in — MultiMart" },
      { name: "description", content: "Log in to MultiMart as a customer or seller." },
      { property: "og:title", content: "Log in — MultiMart" },
      { property: "og:description", content: "Access your MultiMart account." },
    ],
  }),
  component: () => <AuthForm mode="login" />,
});
