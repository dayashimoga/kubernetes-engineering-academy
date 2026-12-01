---
name: curriculum-authoring
description: Authors versioned Kubernetes curriculum modules, prerequisite knowledge-graph edges, Guided/Explore/Challenge modes, and KCNA/CKA/CKAD/CKS/KCSA certification mappings. Use when creating or validating curriculum content.
---

# Curriculum Authoring & Knowledge Graph

## Workflow
1. Conform every lesson/module to the versioned curriculum JSON/YAML schema (`id`, `version`, `track`, `prerequisites`, `learningObjectives`, `modes`, `visualizations`, `labRef`, `certDomains`, `officialRefs`).
2. Ensure DAG acyclicity across prerequisite edges and verify every concept has clear explanation → interactive visual → hands-on practice → check-for-understanding progression.
3. Explicitly support **Guided** (scaffolded steps), **Explore** (open sandbox/inspection), and **Challenge** (unassisted goal verification) learning modes.
4. Cite official Kubernetes/CNCF references and state exact tested Kubernetes version scope.
