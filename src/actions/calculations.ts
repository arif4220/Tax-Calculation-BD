"use server";

import { revalidatePath } from "next/cache";
import { ObjectId } from "mongodb";
import { getCollection } from "@/lib/db/mongo";
import {
  getActiveRuleForYear,
  normalizeObjectId,
  writeAuditLog,
} from "@/lib/db/repositories";
import { requireUser } from "@/lib/auth/server";
import { calculateTax } from "@/lib/tax/engine";
import { saveCalculationSchema } from "@/lib/validators";

export interface ActionResult<T = unknown> {
  ok: boolean;
  error?: string;
  data?: T;
}

export async function saveCalculationAction(
  payload: unknown
): Promise<ActionResult<{ id: string }>> {
  const { user } = await requireUser();
  const parsed = saveCalculationSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || "Invalid calculation input",
    };
  }

  try {
    const { id, title, status, input } = parsed.data;
    const ruleSet = await getActiveRuleForYear(input.assessmentYear);
    // Always recompute on the server — never trust client-supplied tax numbers
    const result = calculateTax(input, ruleSet);

    const col = await getCollection("calculation");
    const now = new Date();

    if (id) {
      const existing = await col.findOne({
        _id: normalizeObjectId(id) as ObjectId,
        userId: user.id,
      });
      if (!existing) {
        return { ok: false, error: "Calculation not found" };
      }

      await col.updateOne(
        { _id: existing._id, userId: user.id },
        {
          $set: {
            title,
            status,
            assessmentYear: input.assessmentYear,
            ruleSetId: ruleSet._id || `seed-${ruleSet.assessmentYear}`,
            ruleSetVersion: ruleSet.version,
            input,
            result,
            updatedAt: now,
          },
        }
      );

      revalidatePath("/dashboard");
      revalidatePath("/dashboard/calculations");
      revalidatePath(`/dashboard/calculations/${id}`);
      return { ok: true, data: { id } };
    }

    const inserted = await col.insertOne({
      userId: user.id,
      title,
      status,
      assessmentYear: input.assessmentYear,
      ruleSetId: ruleSet._id || `seed-${ruleSet.assessmentYear}`,
      ruleSetVersion: ruleSet.version,
      input,
      result,
      createdAt: now,
      updatedAt: now,
    });

    await writeAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      action: "calculation.create",
      entity: "calculation",
      entityId: inserted.insertedId.toHexString(),
      meta: { assessmentYear: input.assessmentYear, status },
    });

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/calculations");
    return { ok: true, data: { id: inserted.insertedId.toHexString() } };
  } catch (err) {
    console.error("saveCalculationAction error:", err);
    return {
      ok: false,
      error: "Database unavailable. Please ensure MongoDB is running and try again.",
    };
  }
}

export async function deleteCalculationAction(id: string): Promise<ActionResult> {
  const { user } = await requireUser();
  try {
    const col = await getCollection("calculation");
    const res = await col.deleteOne({
      _id: normalizeObjectId(id) as ObjectId,
      userId: user.id,
    });
    if (res.deletedCount === 0) {
      return { ok: false, error: "Calculation not found" };
    }
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/calculations");
    return { ok: true };
  } catch {
    return { ok: false, error: "Failed to delete calculation" };
  }
}

export async function duplicateCalculationAction(
  id: string
): Promise<ActionResult<{ id: string }>> {
  const { user } = await requireUser();
  try {
    const col = await getCollection("calculation");
    const existing = await col.findOne({
      _id: normalizeObjectId(id) as ObjectId,
      userId: user.id,
    });
    if (!existing) {
      return { ok: false, error: "Calculation not found" };
    }

    const now = new Date();
    const copy = {
      ...existing,
      _id: undefined,
      title: `${String(existing.title || "Calculation")} (Copy)`,
      status: "draft",
      createdAt: now,
      updatedAt: now,
    };
    delete copy._id;

    const inserted = await col.insertOne(copy);
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/calculations");
    return { ok: true, data: { id: inserted.insertedId.toHexString() } };
  } catch {
    return { ok: false, error: "Failed to duplicate calculation" };
  }
}
