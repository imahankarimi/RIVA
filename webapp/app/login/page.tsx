import { AuthScreen } from "@/components/auth/AuthScreen";

/** Full-page entry for direct links. Guest prompts also reuse AuthScreen. */
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const { mode } = await searchParams;
  return <AuthScreen initialMode={mode === "signup" || mode === "forgot" ? mode : "login"} />;
}
