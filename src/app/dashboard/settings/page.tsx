import { Suspense } from "react";
import { requireUser } from "@/lib/auth/server";
import { SettingsClient } from "@/components/dashboard/settings-client";
import { Skeleton } from "@/components/ui/skeleton";

async function SettingsLoader() {
  const { user } = await requireUser();
  return (
    <SettingsClient
      initial={{
        theme: user.theme || "system",
        language: user.language || "en",
        emailNotifications: user.emailNotifications !== false,
      }}
    />
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-80 max-w-2xl" />}>
      <SettingsLoader />
    </Suspense>
  );
}
