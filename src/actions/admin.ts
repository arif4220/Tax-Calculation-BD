"use server";

import { revalidatePath } from "next/cache";
import { ObjectId } from "mongodb";
import { getCollection } from "@/lib/db/mongo";
import { normalizeObjectId, writeAuditLog } from "@/lib/db/repositories";
import { requireSuperAdmin } from "@/lib/auth/server";
import {
  adminUserActionSchema,
  contentItemSchema,
  taxRuleSetSchema,
} from "@/lib/validators";
import type { ActionResult } from "./calculations";

export async function manageUserAction(payload: unknown): Promise<ActionResult> {
  const { user: admin } = await requireSuperAdmin();
  const parsed = adminUserActionSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: "Invalid user action" };
  }

  const { userId, action } = parsed.data;
  if (userId === admin.id && (action === "suspend" || action === "delete" || action === "demote")) {
    return { ok: false, error: "You cannot perform that action on your own account." };
  }

  try {
    const col = await getCollection("user");
    const filter = ObjectId.isValid(userId) && userId.length === 24
      ? { _id: new ObjectId(userId) }
      : { id: userId };

    let update: Record<string, unknown> = { updatedAt: new Date() };
    if (action === "suspend") update.status = "suspended";
    if (action === "activate") update.status = "active";
    if (action === "delete") update.status = "deleted";
    if (action === "promote") update.role = "super_admin";
    if (action === "demote") update.role = "user";

    await col.updateOne(filter, { $set: update });

    await writeAuditLog({
      actorId: admin.id,
      actorEmail: admin.email,
      action: `user.${action}`,
      entity: "user",
      entityId: userId,
    });

    revalidatePath("/admin");
    revalidatePath("/admin/users");
    revalidatePath("/admin/audit-logs");
    return { ok: true };
  } catch {
    return { ok: false, error: "Failed to update user" };
  }
}

export async function saveTaxRuleSetAction(
  payload: unknown,
  existingId?: string
): Promise<ActionResult<{ id: string }>> {
  const { user: admin } = await requireSuperAdmin();
  const parsed = taxRuleSetSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || "Invalid rule set data",
    };
  }

  try {
    const col = await getCollection("tax_rule_set");
    const now = new Date();
    const data = parsed.data;

    // Ensure only one published rule set is active per assessment year
    if (data.status === "published") {
      await col.updateMany(
        {
          assessmentYear: data.assessmentYear,
          status: "published",
          ...(existingId
            ? { _id: { $ne: normalizeObjectId(existingId) as ObjectId } }
            : {}),
        },
        { $set: { status: "archived", updatedAt: now } }
      );
    }

    if (existingId && ObjectId.isValid(existingId)) {
      await col.updateOne(
        { _id: new ObjectId(existingId) },
        {
          $set: {
            ...data,
            verifiedBy: data.isVerified ? admin.email : undefined,
            verifiedAt: data.isVerified ? now.toISOString() : undefined,
            updatedAt: now,
          },
          $inc: { version: 1 },
        }
      );

      await writeAuditLog({
        actorId: admin.id,
        actorEmail: admin.email,
        action: data.status === "published" ? "rule_set.publish" : "rule_set.update",
        entity: "tax_rule_set",
        entityId: existingId,
        meta: { assessmentYear: data.assessmentYear, status: data.status },
      });

      revalidatePath("/admin/tax-rules");
      revalidatePath("/");
      revalidatePath("/calculator");
      return { ok: true, data: { id: existingId } };
    }

    const latest = await col
      .find({ assessmentYear: data.assessmentYear })
      .sort({ version: -1 })
      .limit(1)
      .toArray();
    const nextVersion = latest.length > 0 ? Number(latest[0].version || 0) + 1 : 1;

    const inserted = await col.insertOne({
      ...data,
      version: nextVersion,
      verifiedBy: data.isVerified ? admin.email : undefined,
      verifiedAt: data.isVerified ? now.toISOString() : undefined,
      createdBy: admin.id,
      createdAt: now,
      updatedAt: now,
    });

    await writeAuditLog({
      actorId: admin.id,
      actorEmail: admin.email,
      action: data.status === "published" ? "rule_set.publish" : "rule_set.create",
      entity: "tax_rule_set",
      entityId: inserted.insertedId.toHexString(),
      meta: { assessmentYear: data.assessmentYear, version: nextVersion },
    });

    revalidatePath("/admin/tax-rules");
    revalidatePath("/");
    revalidatePath("/calculator");
    return { ok: true, data: { id: inserted.insertedId.toHexString() } };
  } catch {
    return { ok: false, error: "Failed to save tax rule set" };
  }
}

export async function publishTaxRuleSetAction(id: string): Promise<ActionResult> {
  const { user: admin } = await requireSuperAdmin();
  try {
    const col = await getCollection("tax_rule_set");
    const target = await col.findOne({ _id: normalizeObjectId(id) as ObjectId });
    if (!target) return { ok: false, error: "Rule set not found" };

    const now = new Date();
    await col.updateMany(
      {
        assessmentYear: target.assessmentYear,
        status: "published",
        _id: { $ne: target._id },
      },
      { $set: { status: "archived", updatedAt: now } }
    );

    await col.updateOne(
      { _id: target._id },
      { $set: { status: "published", updatedAt: now } }
    );

    await writeAuditLog({
      actorId: admin.id,
      actorEmail: admin.email,
      action: "rule_set.publish",
      entity: "tax_rule_set",
      entityId: id,
      meta: { assessmentYear: target.assessmentYear, version: target.version },
    });

    revalidatePath("/admin/tax-rules");
    revalidatePath("/");
    revalidatePath("/calculator");
    return { ok: true };
  } catch {
    return { ok: false, error: "Failed to publish rule set" };
  }
}

export async function saveContentItemAction(
  payload: unknown
): Promise<ActionResult<{ id: string }>> {
  const { user: admin } = await requireSuperAdmin();
  const parsed = contentItemSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message || "Invalid content" };
  }

  try {
    const col = await getCollection("content_item");
    const now = new Date();
    const { id, ...rest } = parsed.data;

    if (id && ObjectId.isValid(id)) {
      await col.updateOne(
        { _id: new ObjectId(id) },
        { $set: { ...rest, updatedAt: now } }
      );
      await writeAuditLog({
        actorId: admin.id,
        actorEmail: admin.email,
        action: "content.update",
        entity: "content_item",
        entityId: id,
        meta: { type: rest.type },
      });
      revalidatePath("/admin/content");
      revalidatePath("/");
      return { ok: true, data: { id } };
    }

    const inserted = await col.insertOne({
      ...rest,
      createdAt: now,
      updatedAt: now,
    });
    await writeAuditLog({
      actorId: admin.id,
      actorEmail: admin.email,
      action: "content.create",
      entity: "content_item",
      entityId: inserted.insertedId.toHexString(),
      meta: { type: rest.type },
    });
    revalidatePath("/admin/content");
    revalidatePath("/");
    return { ok: true, data: { id: inserted.insertedId.toHexString() } };
  } catch {
    return { ok: false, error: "Failed to save content item" };
  }
}

export async function deleteContentItemAction(id: string): Promise<ActionResult> {
  const { user: admin } = await requireSuperAdmin();
  try {
    const col = await getCollection("content_item");
    await col.deleteOne({ _id: normalizeObjectId(id) as ObjectId });
    await writeAuditLog({
      actorId: admin.id,
      actorEmail: admin.email,
      action: "content.delete",
      entity: "content_item",
      entityId: id,
    });
    revalidatePath("/admin/content");
    revalidatePath("/");
    return { ok: true };
  } catch {
    return { ok: false, error: "Failed to delete content item" };
  }
}
