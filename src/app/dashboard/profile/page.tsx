import { Suspense } from "react";
import { requireUser } from "@/lib/auth/server";
import { ProfileFormClient } from "@/components/dashboard/profile-form-client";
import { Skeleton } from "@/components/ui/skeleton";

async function ProfileLoader() {
  const { user } = await requireUser();
  return (
    <ProfileFormClient
      initial={{
        name: user.name,
        email: user.email,
        phone: user.phone || "",
        tin: user.tin || "",
        category: user.category || "general",
        residency: user.residency || "resident",
        location: user.location || "dhakaChattogram",
        role: user.role,
      }}
    />
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 max-w-2xl" />}>
      <ProfileLoader />
    </Suspense>
  );
}
