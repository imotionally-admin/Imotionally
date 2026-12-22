import AuthPage from "@/components/auth/AuthPage";

export const metadata = {
  title: "Reset password",
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return <AuthPage mode="forgot" />;
}
