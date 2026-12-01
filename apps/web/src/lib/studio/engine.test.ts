import { describe, expect, it } from 'vitest';
import {
	GUIDED_PROJECTS,
	REFERENCE_BLUEPRINTS,
	exportKubernetesYaml,
	validateArchitectureDesign
} from './engine';

describe('Architecture Studio deterministic validator & YAML exporter', () => {
	it('validates all 4 enterprise reference blueprints with 100 score and productionReady=true', () => {
		expect(REFERENCE_BLUEPRINTS).toHaveLength(4);
		for (const bp of REFERENCE_BLUEPRINTS) {
			const rep = validateArchitectureDesign(bp.design);
			expect(rep.productionReady).toBe(true);
			expect(rep.score).toBe(100);
			expect(rep.totalCpuCores).toBeGreaterThan(0);
			expect(rep.estimatedMonthlyUsd).toBeGreaterThan(0);
		}
	});

	it('flags SPOF, missing NetworkPolicy, missing KMS, and privileged PSS in guided starter designs', () => {
		const ecommerceReport = validateArchitectureDesign(GUIDED_PROJECTS[0].starterDesign);
		expect(ecommerceReport.productionReady).toBe(false);
		expect(ecommerceReport.findings.some((f) => f.ruleId === 'ARCH-CP-QUORUM' && f.severity === 'critical')).toBe(
			true
		);
		expect(ecommerceReport.findings.some((f) => f.ruleId === 'ARCH-NETPOL-GAP' && f.severity === 'critical')).toBe(
			true
		);

		const pciReport = validateArchitectureDesign(GUIDED_PROJECTS[1].starterDesign);
		expect(pciReport.findings.some((f) => f.ruleId === 'ARCH-PSS-PRIVILEGED' && f.severity === 'critical')).toBe(
			true
		);
		expect(pciReport.findings.some((f) => f.ruleId === 'ARCH-KMS-MISSING' && f.severity === 'critical')).toBe(true);
	});

	it('exports valid multi-document restricted Kubernetes YAML bundle', () => {
		const yaml = exportKubernetesYaml(REFERENCE_BLUEPRINTS[0].design);
		expect(yaml).toContain('pod-security.kubernetes.io/enforce: restricted');
		expect(yaml).toContain('kind: Deployment');
		expect(yaml).toContain('kind: PodDisruptionBudget');
		expect(yaml).toContain('kind: NetworkPolicy');
	});
});
