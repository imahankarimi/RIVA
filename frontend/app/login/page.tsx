import { AuthScreen } from "@/components/auth/AuthScreen";

export default function LoginPage({ searchParams }: { searchParams: { mode?: string } }) {
  const mode = searchParams.mode;
  return <AuthScreen initialMode={mode === "signup" || mode === "forgot" ? mode : "login"} />;
}
