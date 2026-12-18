import Link from "next/link";
import { redirect } from "next/navigation";
import { Button } from "@/components/atoms/Button/Button";
import { LabelInput } from "@/components/molecules/LabelInput/LabelInput";
import { Notice } from "@/components/molecules/Notice/Notice";
import { AuthShell } from "@/components/organisms/AuthShell/AuthShell";
import { signInAction } from "@/lib/domain/actions/auth.actions";
import { getSession } from "@/lib/domain/services/auth.service";
import { getSignInFormState } from "./signInForm.hooks";

type SignInFormProps = {
  searchParams: Promise<{ error?: string; callbackURL?: string }>;
};

export async function SignInForm({ searchParams }: SignInFormProps) {
  const session = await getSession();
  const params = await searchParams;

  if (session) {
    redirect(params.callbackURL || "/dashboard");
  }

  const { callbackURL, error, fields } = getSignInFormState(params);

  return (
    <AuthShell
      title="Welcome back"
      description="Sign in to continue to your groups."
      footer={
        <>
          New here?{" "}
          <Link href="/sign-up" className="font-medium text-primary hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      {error ? <Notice className="mb-5">{error}</Notice> : null}

      <form action={signInAction} className="space-y-4">
        <input type="hidden" name="callbackURL" value={callbackURL} />

        {fields.map((field) => (
          <LabelInput key={field.name} {...field} />
        ))}

        <Button type="submit" block className="mt-2">
          Sign in
        </Button>
      </form>
    </AuthShell>
  );
}
