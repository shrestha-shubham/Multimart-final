import { createFileRoute } from "@tanstack/react-router";
import { AuthForm } from "@/components/site/AuthForm";

export const Route = createFileRoute("/register")({
  validateSearch: (s: Record<string, unknown>): { role?: "seller" | "customer" | undefined } => ({ role: s["role"] === "seller" ? "seller" : undefined }),
  head: () => ({
    meta: [
      { title: "Create an Account — MultiMart" },
      { name: "description", content: "Register as a MultiMart customer or open your own seller store." },
      { property: "og:title", content: "Create an Account — MultiMart" },
      { property: "og:description", content: "Join MultiMart as a customer or seller." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Register,
});

function Register() {
  const { role } = Route.useSearch();
  return <AuthForm key={role} mode="register" initialRole={role ?? "customer"} />;
}
