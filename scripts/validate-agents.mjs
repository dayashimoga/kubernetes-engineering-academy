#!/usr/bin/env node
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';

const ROOT = process.cwd();
const ALLOWED_TOOLS = new Set([
  'read_file',
  'edit_file',
  'write_file',
  'run_command',
  'send_message',
  'search_web',
  'ask_question',
  'update_focus',
  'update_steps',
  'invoke_subagent',
  'manage_subagents',
  'define_subagent',
  'run_workflow'
]);
const ALLOWED_POLICIES = new Set(['off', 'auto', 'eager', 'sandbox']);

const errors = [];

// 1. Validate AGENTS.md
const agentsMdPath = join(ROOT, 'AGENTS.md');
if (!existsSync(agentsMdPath)) {
  errors.push('Missing root AGENTS.md');
} else {
  const size = statSync(agentsMdPath).size;
  const raw = readFileSync(agentsMdPath, 'utf8');
  if (size > 24000) {
    errors.push(`AGENTS.md exceeds 24,000 bytes (${size})`);
  }
  if (raw.startsWith('---\n') || raw.startsWith('---\r\n')) {
    errors.push('AGENTS.md must not include YAML frontmatter per Antigravity rules spec');
  }
}

function parseFrontmatter(content, filePath) {
  const normalized = content.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) {
    errors.push(`${filePath}: missing YAML frontmatter start`);
    return null;
  }
  const endIdx = normalized.indexOf('\n---\n', 4);
  if (endIdx === -1) {
    errors.push(`${filePath}: missing YAML frontmatter end`);
    return null;
  }
  const yamlText = normalized.slice(4, endIdx);
  const data = {};
  let currentKey = null;
  for (const line of yamlText.split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const listMatch = line.match(/^\s+-\s+(.+)$/);
    if (listMatch && currentKey) {
      if (!Array.isArray(data[currentKey])) data[currentKey] = [];
      data[currentKey].push(listMatch[1].trim());
      continue;
    }
    const kvMatch = line.match(/^([a-zA-Z0-9_]+):\s*(.*)$/);
    if (kvMatch) {
      const [, k, v] = kvMatch;
      currentKey = k;
      if (v === '') {
        data[k] = [];
      } else if (v === 'true') {
        data[k] = true;
      } else if (v === 'false') {
        data[k] = false;
      } else {
        data[k] = v.replace(/^["']|["']$/g, '');
      }
    }
  }
  return data;
}

// 2. Validate Skills
const skillsDir = join(ROOT, '.agents', 'skills');
const skillDirs = existsSync(skillsDir)
  ? readdirSync(skillsDir, { withFileTypes: true }).filter((d) => d.isDirectory())
  : [];

if (skillDirs.length < 18) {
  errors.push(`Expected at least 18 skills, found ${skillDirs.length}`);
}

const validSkillNames = new Set();
for (const dir of skillDirs) {
  const skillPath = join(skillsDir, dir.name, 'SKILL.md');
  if (!existsSync(skillPath)) {
    errors.push(`Skill ${dir.name} is missing SKILL.md`);
    continue;
  }
  const fm = parseFrontmatter(readFileSync(skillPath, 'utf8'), skillPath);
  if (!fm) continue;
  if (fm.name !== dir.name) {
    errors.push(`${skillPath}: frontmatter name "${fm.name}" does not match directory "${dir.name}"`);
  }
  if (!/^[a-z0-9-]+$/.test(String(fm.name || ''))) {
    errors.push(`${skillPath}: invalid skill name "${fm.name}"`);
  }
  if (!fm.description || String(fm.description).length < 20) {
    errors.push(`${skillPath}: description missing or too short`);
  }
  validSkillNames.add(dir.name);
}

// 3. Validate Agents
const agentsDir = join(ROOT, '.agents', 'agents');
const agentFiles = existsSync(agentsDir)
  ? readdirSync(agentsDir).filter((f) => f.endsWith('.md'))
  : [];

if (agentFiles.length !== 16) {
  errors.push(`Expected 16 specialist agent files, found ${agentFiles.length}`);
}

for (const file of agentFiles) {
  const agentPath = join(agentsDir, file);
  const expectedName = basename(file, '.md');
  const fm = parseFrontmatter(readFileSync(agentPath, 'utf8'), agentPath);
  if (!fm) continue;
  if (fm.name !== expectedName) {
    errors.push(`${agentPath}: frontmatter name "${fm.name}" does not match filename "${expectedName}"`);
  }
  if (!fm.description || String(fm.description).length < 20) {
    errors.push(`${agentPath}: description missing or too short`);
  }
  if (fm.subagent !== true) {
    errors.push(`${agentPath}: subagent must be true`);
  }
  if (!ALLOWED_POLICIES.has(String(fm.commandExecutionPolicy))) {
    errors.push(`${agentPath}: invalid commandExecutionPolicy "${fm.commandExecutionPolicy}"`);
  }
  if (!Array.isArray(fm.tools) || fm.tools.length === 0) {
    errors.push(`${agentPath}: tools list missing or empty`);
  } else {
    for (const tool of fm.tools) {
      if (!ALLOWED_TOOLS.has(tool)) {
        errors.push(`${agentPath}: unverified/invalid tool "${tool}"`);
      }
    }
  }
  if (Array.isArray(fm.skills)) {
    for (const ref of fm.skills) {
      const m = String(ref).match(/^skills\/([a-z0-9-]+)$/);
      if (!m || !validSkillNames.has(m[1])) {
        errors.push(`${agentPath}: referenced skill "${ref}" not found in .agents/skills/`);
      }
    }
  }
}

if (errors.length > 0) {
  console.error('Antigravity customization validation FAILED:');
  for (const e of errors) console.error(` - ${e}`);
  process.exit(1);
}

console.log(
  `OK: Validated AGENTS.md, ${agentFiles.length} specialist agents, and ${skillDirs.length} reusable skills.`
);
