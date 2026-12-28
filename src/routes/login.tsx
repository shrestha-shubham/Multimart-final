import { createFileRoute } from "@tanstack/react-router";
import { AuthForm } from "@/components/site/AuthForm";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Log in — MultiMart" },
      { name: "description", content: "Log in to MultiMart as a customer, seller or admin." },
      { property: "og:title", content: "Log in — MultiMart" },
      { property: "og:description", content: "Access your MultiMart account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <AuthForm mode="login" />,
});
