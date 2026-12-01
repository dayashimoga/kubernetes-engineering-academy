#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';

const ROOT = process.cwd();

const REQUIRED_DOCS = [
  'README.md',
  'AGENTS.md',
  'CONTRIBUTING.md',
  'SECURITY.md',
  'ROADMAP.md',
  'PROJECT_STATUS.md',
  'TODO.md',
  'CHANGELOG.md',
  'docs/PRD.md',
  'docs/REQUIREMENTS.md',
  'docs/ARCHITECTURE.md',
  'docs/TECH_STACK.md',
  'docs/DATA_MODEL.md',
  'docs/API_SPECIFICATION.md',
  'docs/SECURITY_AND_THREAT_MODEL.md',
  'docs/UX_AND_DESIGN_SYSTEM.md',
  'docs/CURRICULUM.md',
  'docs/CURRICULUM_COVERAGE.md',
  'docs/LAB_ARCHITECTURE.md',
  'docs/SCENARIO_SPECIFICATION.md',
  'docs/TEST_STRATEGY.md',
  'docs/DEPLOYMENT_GUIDE.md',
  'docs/USER_GUIDE.md',
  'docs/DEVELOPER_GUIDE.md'
];

const errors = [];

for (const rel of REQUIRED_DOCS) {
  const full = join(ROOT, rel);
  if (!existsSync(full)) {
    errors.push(`Missing required document: ${rel}`);
  } else if (readFileSync(full, 'utf8').trim().length < 100) {
    errors.push(`Document appears empty/stub: ${rel}`);
  }
}

const adrDir = join(ROOT, 'docs', 'adr');
const adrs = existsSync(adrDir) ? readdirSync(adrDir).filter((f) => f.endsWith('.md')) : [];
if (adrs.length < 5) {
  errors.push(`Expected at least 5 ADRs in docs/adr, found ${adrs.length}`);
}

// Check relative markdown links across root & docs/
function collectMarkdownFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === 'node_modules') continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectMarkdownFiles(full));
    } else if (entry.name.endsWith('.md')) {
      out.push(full);
    }
  }
  return out;
}

const mdFiles = collectMarkdownFiles(ROOT);
const linkRe = /\[[^\]]*\]\(([^)]+)\)/g;

for (const file of mdFiles) {
  const raw = readFileSync(file, 'utf8');
  let m;
  while ((m = linkRe.exec(raw)) !== null) {
    const target = m[1].split('#')[0].trim();
    if (
      !target ||
      target.startsWith('http://') ||
      target.startsWith('https://') ||
      target.startsWith('mailto:')
    ) {
      continue;
    }
    const resolved = resolve(dirname(file), target);
    if (!existsSync(resolved)) {
      errors.push(`Broken link in ${file}: "${m[1]}" -> ${resolved}`);
    }
  }
}

if (errors.length > 0) {
  console.error('Documentation validation FAILED:');
  for (const e of errors) console.error(` - ${e}`);
  process.exit(1);
}

console.log(
  `OK: Verified ${REQUIRED_DOCS.length} required docs, ${adrs.length} ADRs, and all relative markdown links across ${mdFiles.length} files.`
);
