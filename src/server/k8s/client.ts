import { KubeConfig, CoreV1Api } from "@kubernetes/client-node";

let cachedApi: CoreV1Api | null = null;

// Lazy: the kubeconfig file is only present via a runtime volume mount, not
// at Docker build time, so this must not run at module import.
export function getCoreApi(): CoreV1Api {
  if (!cachedApi) {
    const kc = new KubeConfig();
    kc.loadFromFile(process.env.KUBECONFIG ?? `${process.env.HOME}/.kube/config`);
    cachedApi = kc.makeApiClient(CoreV1Api);
  }
  return cachedApi;
}

export const DEFAULT_EXCLUDED_NAMESPACES = [
  "kube-system",
  "kube-public",
  "kube-node-lease",
  "local-path-storage",
  "kubernetes-dashboard",
];
