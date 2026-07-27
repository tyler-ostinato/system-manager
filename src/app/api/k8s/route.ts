export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { getK8sHealth } from "@/server/k8s/health";
import { ensureNamespacesSeeded, getEnabledNamespaceFilter } from "@/server/k8s/namespaces";

export async function GET() {
  try {
    await ensureNamespacesSeeded();
    const filter = getEnabledNamespaceFilter();
    const pods = await getK8sHealth(filter);
    return NextResponse.json({ pods });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to query Kubernetes" },
      { status: 500 }
    );
  }
}
