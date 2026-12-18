import test from 'node:test';
import assert from 'node:assert/strict';
import { KIT } from './toolkit.js';
import { skills, toolCount, projectCount } from './skillIndex.js';

test('the open index lists every tool once and includes every project and use',()=>{
  const entries=skills.flatMap(area=>area.rows.flatMap(row=>row.tools));
  assert.equal(entries.length,toolCount);
  assert.deepEqual(entries.map(t=>t.id).sort(),Object.keys(KIT.byId).sort());
  assert.equal(new Set(entries.flatMap(t=>t.uses.map(u=>u.project.slug))).size,projectCount);
  for (const area of skills) for (const row of area.rows) for (const tool of row.tools){
    const projects=row.projects.map(p=>p.slug);
    assert.deepEqual([...projects].sort(),tool.uses.map(u=>u.project.slug).sort());
    for(const u of tool.uses) assert.ok(u.note && u.kind && u.project.repo);
  }
});
