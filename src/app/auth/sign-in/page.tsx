import SignInForm from "@/components/auth/SignInForm";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; verify?: string }>;
}) {
  const params = await searchParams;
  const initialMessage =
    params.verify === "1"
      ? "Confirm your email address before accessing Skulpply."
      : "";
  const initialError = params.error
    ? "We could not complete sign-in. Please try again."
    : "";
  return (
    <SignInForm
      initialMessage={initialMessage}
      initialError={initialError}
    />
  );
}
