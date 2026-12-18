"use server";

import { redirect } from "next/navigation";
import {
  signIn,
  signOut,
  signUp,
} from "@/lib/domain/services/auth.service";
import { checkRateLimit, getClientIp } from "@/lib/domain/services/rate-limit.service";

function readField(formData: FormData, name: string): string {
  return String(formData.get(name) ?? "").trim();
}

/** Only same-site paths, so a crafted link cannot bounce users to another site after sign-in. */
function safeCallback(value: string): string {
  return value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\") ? value : "/dashboard";
}

export async function signInAction(formData: FormData) {
  const email = readField(formData, "email");
  const password = readField(formData, "password");
  const callbackURL = safeCallback(readField(formData, "callbackURL"));

  // These server-side calls bypass Better Auth's HTTP rate limiter, so limit them here:
  // per IP, and per email to slow password guessing against one account.
  const ip = await getClientIp();
  for (const limit of [
    await checkRateLimit("SIGN_IN_IP", ip),
    await checkRateLimit("SIGN_IN_EMAIL", email.toLowerCase()),
  ]) {
    if (!limit.ok) redirect(`/sign-in?error=${encodeURIComponent(limit.error)}`);
  }

  const result = await signIn({ email, password, callbackURL, rememberMe: true });

  if (!result.ok) {
    redirect(`/sign-in?error=${encodeURIComponent(result.error)}`);
  }

  redirect(callbackURL);
}

export async function signUpAction(formData: FormData) {
  const name = readField(formData, "name");
  const email = readField(formData, "email");
  const password = readField(formData, "password");
  const callbackURL = safeCallback(readField(formData, "callbackURL"));

  const limit = await checkRateLimit("SIGN_UP_IP", await getClientIp());
  if (!limit.ok) redirect(`/sign-up?error=${encodeURIComponent(limit.error)}`);

  const result = await signUp({ name, email, password, callbackURL });

  if (!result.ok) {
    redirect(`/sign-up?error=${encodeURIComponent(result.error)}`);
  }

  redirect(callbackURL);
}

export async function signOutAction() {
  const result = await signOut();

  if (!result.ok) {
    redirect(`/dashboard?error=${encodeURIComponent(result.error)}`);
  }

  redirect("/sign-in");
}
