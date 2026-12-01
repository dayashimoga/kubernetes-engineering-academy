---
name: linux-networking
description: Covers Linux kernel namespaces, cgroups v2, virtual Ethernet pairs, bridges, iptables/nftables/eBPF, DNS resolution, TCP/HTTP diagnostics, and packet routing. Use when authoring foundational systems lessons, CNI visualizations, or network troubleshooting labs.
---

# Linux & Networking Foundations

## Workflow
1. Map container primitives directly to Linux mechanics: PID/NET/MNT/IPC/UTS/USER namespaces, `cgroups v2` CPU/memory/PID controllers, and `overlayfs` layers.
2. Trace packet paths end-to-end: Pod `eth0` → `veth` pair → host bridge/CNI datapath → `kube-proxy` (iptables/IPVS/eBPF) → CoreDNS (`/etc/resolv.conf`, `ndots:5`) → Ingress/Gateway API.
3. Include real diagnostic command progression (`ip addr`, `ip route`, `ss -tulpn`, `dig`/`nslookup`, `tcpdump`, `curl -v`) in troubleshooting guides.
