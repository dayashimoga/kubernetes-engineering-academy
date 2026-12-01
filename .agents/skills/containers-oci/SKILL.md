---
name: containers-oci
description: Covers OCI image specifications, multi-stage Containerfiles, containerd/CRI-O CRI runtimes, rootless Podman workflows, and image size hygiene. Use when building container lessons, lab images, or optimizing the 30 GB Windows 11 Podman budget.
---

# Containers & OCI Runtime Standards

## Workflow
1. Enforce OCI-compliant multi-stage builds with pinned base image tags/digests, non-root `USER`, and minimal runtime layers (`distroless` or slim Alpine/Debian).
2. Keep local Podman storage under the **30 GB hard cap** on Windows 11: avoid bloated images, share base layers across lab scenarios, and prune dangling layers cleanly.
3. Teach CRI abstractions accurately (`containerd`, `runc`, shim processes, image pull secrets, `imagePullPolicy`).
