import AuthPage from "@/components/auth/AuthPage";

export const metadata = {
  title: "Create an account",
  robots: { index: false, follow: false },
};

export default function RegisterPage() {
  return <AuthPage mode="register" />;
}
