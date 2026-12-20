"use server";

import { revalidatePath } from "next/cache";
import { ObjectId } from "mongodb";
import { getCollection } from "@/lib/db/mongo";
import { writeAuditLog } from "@/lib/db/repositories";
import { requireUser } from "@/lib/auth/server";
import {
  preferencesUpdateSchema,
  profileUpdateSchema,
} from "@/lib/validators";
import type { ActionResult } from "./calculations";

export async function updateProfileAction(
  payload: unknown
): Promise<ActionResult> {
  const { user } = await requireUser();
  const parsed = profileUpdateSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || "Invalid profile data",
    };
  }

  try {
    const col = await getCollection("user");
    const filter = ObjectId.isValid(user.id) && user.id.length === 24
      ? { _id: new ObjectId(user.id) }
      : { id: user.id };

    await col.updateOne(filter, {
      $set: {
        name: parsed.data.name,
        phone: parsed.data.phone || "",
        tin: parsed.data.tin || "",
        category: parsed.data.category,
        residency: parsed.data.residency,
        location: parsed.data.location,
        updatedAt: new Date(),
      },
    });

    revalidatePath("/dashboard/profile");
    revalidatePath("/dashboard");
    return { ok: true };
  } catch {
    return { ok: false, error: "Failed to update profile" };
  }
}

export async function updatePreferencesAction(
  payload: unknown
): Promise<ActionResult> {
  const { user } = await requireUser();
  const parsed = preferencesUpdateSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || "Invalid preferences",
    };
  }

  try {
    const col = await getCollection("user");
    const filter = ObjectId.isValid(user.id) && user.id.length === 24
      ? { _id: new ObjectId(user.id) }
      : { id: user.id };

    await col.updateOne(filter, {
      $set: {
        theme: parsed.data.theme,
        language: parsed.data.language,
        emailNotifications: parsed.data.emailNotifications,
        updatedAt: new Date(),
      },
    });

    revalidatePath("/dashboard/settings");
    return { ok: true };
  } catch {
    return { ok: false, error: "Failed to update preferences" };
  }
}

export async function requestAccountDeletionAction(): Promise<ActionResult> {
  const { user } = await requireUser();
  if (user.role === "super_admin") {
    return { ok: false, error: "Super Admin accounts cannot be self-deleted." };
  }
  try {
    const col = await getCollection("user");
    const filter = ObjectId.isValid(user.id) && user.id.length === 24
      ? { _id: new ObjectId(user.id) }
      : { id: user.id };

    await col.updateOne(filter, {
      $set: { status: "deleted", updatedAt: new Date() },
    });

    await writeAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      action: "user.self_delete",
      entity: "user",
      entityId: user.id,
    });
    return { ok: true };
  } catch {
    return { ok: false, error: "Failed to process deletion request" };
  }
}
