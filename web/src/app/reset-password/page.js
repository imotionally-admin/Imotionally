import AuthPage from "@/components/auth/AuthPage";

export const metadata = {
  title: "Choose a new password",
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  return <AuthPage mode="reset" />;
}
