import { createFileRoute } from "@tanstack/react-router";
import { AuthForm } from "@/components/site/AuthForm";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [
    { title: "Sign in to MultiMart — Your Account" },
    { name: "description", content: "Securely sign in to your MultiMart customer, seller or admin account." },
    { property: "og:title", content: "Sign in to MultiMart" },
    { property: "og:description", content: "Access your local marketplace account." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: () => <AuthForm mode="login" />,
});