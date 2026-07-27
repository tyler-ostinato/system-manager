export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { db } from "@/server/db/client";
import { kubeNamespaces } from "@/server/db/schema";
import { eq } from "drizzle-orm";
import { ensureNamespacesSeeded } from "@/server/k8s/namespaces";

export async function GET() {
  await ensureNamespacesSeeded();
  const rows = db.select().from(kubeNamespaces).all();
  return NextResponse.json({ namespaces: rows });
}

export async function PATCH(req: Request) {
  const body = (await req.json()) as { id: number; enabled: boolean };
  db.update(kubeNamespaces).set({ enabled: body.enabled }).where(eq(kubeNamespaces.id, body.id)).run();
  return NextResponse.json({ ok: true });
}
