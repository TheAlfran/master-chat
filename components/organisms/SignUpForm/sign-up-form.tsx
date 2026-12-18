import Link from "next/link";
import { redirect } from "next/navigation";
import { Button } from "@/components/atoms/Button/Button";
import { LabelInput } from "@/components/molecules/LabelInput/LabelInput";
import { Notice } from "@/components/molecules/Notice/Notice";
import { AuthShell } from "@/components/organisms/AuthShell/AuthShell";
import { signUpAction } from "@/lib/domain/actions/auth.actions";
import { getSession } from "@/lib/domain/services/auth.service";
import { getSignUpFormState } from "./signUpForm.hooks";

type SignUpFormProps = {
  searchParams: Promise<{ error?: string; callbackURL?: string }>;
};

export async function SignUpForm({ searchParams }: SignUpFormProps) {
  const session = await getSession();
  const params = await searchParams;

  if (session) {
    redirect(params.callbackURL || "/dashboard");
  }

  const { callbackURL, error, fields } = getSignUpFormState(params);

  return (
    <AuthShell
      title="Create your account"
      description="Join Master Chat and start a group in seconds."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/sign-in" className="font-medium text-primary hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      {error ? <Notice className="mb-5">{error}</Notice> : null}

      <form action={signUpAction} className="space-y-4">
        <input type="hidden" name="callbackURL" value={callbackURL} />

        {fields.map((field) => (
          <LabelInput key={field.name} {...field} />
        ))}

        <Button type="submit" block className="mt-2">
          Create account
        </Button>
      </form>
    </AuthShell>
  );
}
