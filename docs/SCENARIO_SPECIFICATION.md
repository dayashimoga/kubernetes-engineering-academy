# Scenario & Fault-Injection Specification

**Document ID**: `KEA-SCN-001` | **Version**: 1.0.0

---

## 1. Scenario Definition Schema

Every scenario lives in `content/scenarios/<id>/scenario.yaml` with deterministic setup, fault injection, hints, objective grading rules, and post-mortem explanation:

```yaml
id: scn-dns-ndots-outage
version: "1.0.0"
title: "CoreDNS Latency & Service Resolution Failure"
category: networking        # troubleshooting | networking | storage | security | sre | performance | dr | multi-cluster
difficulty: intermediate
runtime: local_kind         # local_kind | remote_isolated
estimatedMinutes: 20
certDomains: [CKA, CKAD]
setupManifests:
  - manifests/01-app.yaml
faultInjectors:
  - type: manifest_patch
    target: manifests/02-broken-service-selector.yaml
  - type: network_policy
    target: manifests/03-block-coredns-udp53.yaml
assertions:
  - id: svc-endpoints-ready
    type: kubernetes_endpoints_nonempty
    namespace: checkout
    name: payment-svc
  - id: app-http-200
    type: pod_http_probe
    namespace: checkout
    selector: app=frontend
    url: "http://payment-svc.checkout.svc.cluster.local:8080/healthz"
    expectedStatus: 200
```

---

## 2. Scenario Categories (Stage 6 Target Coverage)

1. **Troubleshooting**: `CrashLoopBackOff`, `ImagePullBackOff`, `OOMKilled`, `CreateContainerConfigError`, `Pending` (taints/affinity/insufficient CPU).
2. **Networking & DNS**: Selector mismatch (`EndpointSlice` empty), CoreDNS blockage (`UDP/TCP 53`), `NetworkPolicy` default-deny regression, Ingress/Gateway path mismatch.
3. **Storage**: Stuck `Pending` PVC (`StorageClass` mismatch, `ReadWriteOnce` multi-node attach conflict).
4. **Security**: Over-privileged Pod blocked by PSS `restricted`, broken RBAC `ServiceAccount` permissions, leaked Secret cleanup.
5. **SRE / Performance / DR**: PDB blocking `kubectl drain`, broken `readinessProbe` causing cascading timeouts, HPA thrashing, `etcd` snapshot restore, multi-cluster failover.

---

## 3. Grader Integrity Rules

- All assertions execute server-side in Go against the real Kubernetes API / Pod exec probe.
- Every assertion returns exact observed vs. expected evidence (`observedEndpoints: 0`, `expected >= 1`) so learners debug with real engineering telemetry.
