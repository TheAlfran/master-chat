import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ChatApp } from "@/components/organisms/ChatApp/ChatApp";
import { listGroupsAction } from "@/lib/domain/actions/chat.actions";
import { getSession } from "@/lib/domain/services/auth.service";

export const metadata: Metadata = {
  title: "Dashboard | Master Chat",
};

type DashboardPageProps = {
  searchParams: Promise<{ group?: string }>;
};

function DashboardSkeleton() {
  return (
    <div className="flex h-dvh w-full bg-surface">
      <div className="hidden w-80 bg-surface-container-low md:block lg:w-96" />
      <div className="flex flex-1 items-center justify-center bg-surface-container-lowest text-sm text-on-surface-muted">
        Loading…
      </div>
    </div>
  );
}

async function Dashboard({ searchParams }: DashboardPageProps) {
  const session = await getSession();
  if (!session) redirect("/sign-in?callbackURL=/dashboard");

  const params = await searchParams;
  // Show load errors in the app: redirecting to sign-in would loop, since the user is signed in.
  const groups = await listGroupsAction();

  return (
    <ChatApp
      user={{ id: session.user.id, name: session.user.name, email: session.user.email }}
      initialGroups={groups.ok ? groups.data : []}
      initialGroupId={params.group ?? null}
      initialError={groups.ok ? null : groups.error}
      // Not a secret: the browser connects here with sealed queries only.
      realtimeUrl={process.env.NEON_REALTIME_SECRET ? process.env.NEON_REALTIME_URL ?? null : null}
    />
  );
}

export default function DashboardPage({ searchParams }: DashboardPageProps) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Dashboard searchParams={searchParams} />
    </Suspense>
  );
}
