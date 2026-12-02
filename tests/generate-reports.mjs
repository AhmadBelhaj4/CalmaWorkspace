import fs from 'node:fs';
import path from 'node:path';

const vitestPath = process.argv[2] || 'reports/vitest-results-20261202.json';
const pwPath = process.argv[3] || 'reports/e2e-results-20261202-all.json';

const vitestJson = JSON.parse(fs.readFileSync(vitestPath, 'utf8'));
const pwJson = JSON.parse(fs.readFileSync(pwPath, 'utf8'));

// Collect all Vitest test results by prefix / full name
const unitResults = new Map();
for (const fileResult of vitestJson.testResults || []) {
  for (const assertion of fileResult.assertionResults || []) {
    const title = assertion.title;
    const status = assertion.status === 'passed' ? 'passed' : 'failed';
    unitResults.set(title, status);
  }
}

// Collect all Playwright results across projects
// Map<testId, Array<{ project: string, status: string, title: string }>>
const e2eResults = [];
function walkSuites(suites) {
  for (const suite of suites || []) {
    for (const spec of suite.specs || []) {
      const title = spec.title || '';
      for (const t of spec.tests || []) {
        const project = t.projectName || 'unknown';
        const lastResult = (t.results || [])[t.results.length - 1];
        const status = lastResult?.status || 'skipped';
        e2eResults.push({ title, project, status });
      }
    }
    walkSuites(suite.suites);
  }
}
walkSuites(pwJson.suites);

function findE2EByPrefix(prefix) {
  const re = new RegExp(`(^|[\\s,])${prefix.replace('.', '\\.')}([\\s:,]|$)`);
  return e2eResults.filter((r) => re.test(r.title));
}

function findUnitByPrefix(prefix) {
  const re = new RegExp(`(^|[\\s&,])${prefix.replace('.', '\\.')}([\\s:,]|$)`);
  const matches = [];
  for (const [title, status] of unitResults.entries()) {
    if (re.test(title)) {
      matches.push({ title, status });
    }
  }
  return matches;
}

const JIRA_MATRIX = [
  { jira: 'SCRUM-10', story: 'US1.1', sprint: 'Sprint 1', prio: 'Haute', pts: 5, e2e: ['DEMO-US1.1', 'A1.1a', 'A1.1b', 'A1.1c', 'A1.1d'], unit: ['US1.1'] },
  { jira: 'SCRUM-11', story: 'US2.1', sprint: 'Sprint 1', prio: 'Haute', pts: 3, e2e: ['DEMO-US2.1', 'A2.1a', 'A2.1b', 'A2.1c', 'A2.1d'], unit: ['US1.1 & US2.1'] },
  { jira: 'SCRUM-12', story: 'US1.2', sprint: 'Sprint 1', prio: 'Moyenne', pts: 3, e2e: ['A1.2a', 'A1.2b'], unit: [] },
  { jira: 'SCRUM-13', story: 'US1.3', sprint: 'Sprint 1', prio: 'Haute', pts: 3, e2e: ['A1.3a', 'A1.3b'], unit: [] },
  { jira: 'SCRUM-14', story: 'US1.4', sprint: 'Sprint 1', prio: 'Moyenne', pts: 3, e2e: ['A1.4a'], unit: [] },
  { jira: 'SCRUM-15', story: 'US1.5', sprint: 'Sprint 1', prio: 'Basse', pts: 2, e2e: ['A1.5a', 'A1.5b', 'A1.5c'], unit: ['US1.5'], note: 'under DEC-09' },
  { jira: 'SCRUM-16', story: 'US2.2', sprint: 'Sprint 1', prio: 'Moyenne', pts: 2, e2e: ['A2.2a', 'A2.2b'], unit: [] },
  { jira: 'SCRUM-17', story: 'US2.3', sprint: 'Sprint 1', prio: 'Basse', pts: 3, e2e: ['A2.3a', 'A2.3b', 'A2.3c'], unit: ['US1.5 & US2.3'] },
  { jira: 'SCRUM-18', story: 'US3.1', sprint: 'Sprint 1', prio: 'Haute', pts: 5, e2e: ['DEMO-US3.1', 'A3.1a', 'A3.1b'], unit: ['US3.1'] },
  { jira: 'SCRUM-19', story: 'US3.2', sprint: 'Sprint 1', prio: 'Moyenne', pts: 3, e2e: ['A3.2a'], unit: [] },
  { jira: 'SCRUM-20', story: 'US3.3', sprint: 'Sprint 1', prio: 'Basse', pts: 3, e2e: ['A3.3a', 'A3.3b'], unit: [], note: 'under DEC-08' },
  { jira: 'SCRUM-21', story: 'US3.4', sprint: 'Sprint 1', prio: 'Haute', pts: 5, e2e: ['A3.4a', 'A3.4b'], unit: ['B7'] },
  { jira: 'SCRUM-22', story: 'US4.1', sprint: 'Sprint 1', prio: 'Haute', pts: 8, e2e: ['DEMO-US4.1', 'A4.1a', 'A4.1b'], unit: ['US4.1'] },
  { jira: 'SCRUM-23', story: 'US4.2', sprint: 'Sprint 1', prio: 'Moyenne', pts: 2, e2e: ['A4.2a'], unit: [] },
  { jira: 'SCRUM-24', story: 'US4.3', sprint: 'Sprint 1', prio: 'Basse', pts: 3, e2e: ['A4.3a'], unit: [] },
  { jira: 'SCRUM-25', story: 'US5.1', sprint: 'Sprint 2', prio: 'Haute', pts: 8, e2e: ['DEMO-US5.1', 'A5.1a'], unit: ['US5.1', 'B11'], defect: 'DEF-001' },
  { jira: 'SCRUM-26', story: 'US5.2', sprint: 'Sprint 2', prio: 'Haute', pts: 8, e2e: ['DEMO-US5.2', 'A5.2a', 'A5.2b'], unit: ['US5.2'] },
  { jira: 'SCRUM-27', story: 'US5.3', sprint: 'Sprint 2', prio: 'Haute', pts: 3, e2e: ['A5.3a', 'A5.3b'], unit: [] },
  { jira: 'SCRUM-28', story: 'US5.4', sprint: 'Sprint 2', prio: 'Moyenne', pts: 5, e2e: ['A5.4a', 'A5.4c', 'A5.4e'], unit: ['B10'], note: 'under DEC-06/07' },
  { jira: 'SCRUM-29', story: 'US5.5', sprint: 'Sprint 2', prio: 'Moyenne', pts: 3, e2e: ['A5.5a'], unit: [] },
  { jira: 'SCRUM-30', story: 'US6.1', sprint: 'Sprint 2', prio: 'Haute', pts: 8, e2e: ['DEMO-US6.1', 'A6.1a'], unit: ['B1'], note: 'under DEC-04' },
  { jira: 'SCRUM-31', story: 'US6.2', sprint: 'Sprint 2', prio: 'Haute', pts: 3, e2e: ['DEMO-US6.2', 'A6.2a'], unit: ['B5'] },
  { jira: 'SCRUM-32', story: 'US6.3', sprint: 'Sprint 2', prio: 'Haute', pts: 3, e2e: ['A6.3a'], unit: ['B6'] },
  { jira: 'SCRUM-33', story: 'US6.4', sprint: 'Sprint 2', prio: 'Haute', pts: 5, e2e: ['DEMO-US6.4', 'A6.4a'], unit: ['B2', 'B3', 'B4'], note: 'under DEC-02/03' },
  { jira: 'SCRUM-34', story: 'US6.5', sprint: 'Sprint 2', prio: 'Moyenne', pts: 5, e2e: ['A6.5a'], unit: ['B8'], note: 'under DEC-05' },
  { jira: 'SCRUM-35', story: 'US7.1', sprint: 'Sprint 3', prio: 'Haute', pts: 3, e2e: ['A7.1a', 'A7.1b'], unit: [], defect: 'DEF-005' },
  { jira: 'SCRUM-36', story: 'US7.2', sprint: 'Sprint 3', prio: 'Haute', pts: 5, e2e: ['DEMO-US7.2', 'A7.2a', 'A7.2b', 'A7.2c'], unit: ['B9'], note: 'under DEC-01' },
  { jira: 'SCRUM-37', story: 'US7.3', sprint: 'Sprint 3', prio: 'Haute', pts: 5, e2e: ['DEMO-US7.3', 'A7.3a', 'A7.3b'], unit: [] },
  { jira: 'SCRUM-38', story: 'US7.4', sprint: 'Sprint 3', prio: 'Haute', pts: 3, e2e: ['A7.4a', 'A7.4b'], unit: [], defect: 'DEF-002' },
  { jira: 'SCRUM-39', story: 'US7.5', sprint: 'Sprint 3', prio: 'Moyenne', pts: 3, e2e: ['A7.5a'], unit: [] },
  { jira: 'SCRUM-40', story: 'US7.6', sprint: 'Sprint 3', prio: 'Basse', pts: 2, e2e: ['A7.6a'], unit: [] },
  { jira: 'SCRUM-41', story: 'US8.1', sprint: 'Sprint 3', prio: 'Haute', pts: 5, e2e: ['DEMO-US8.1', 'A8.1a'], unit: ['US8.1'] },
  { jira: 'SCRUM-42', story: 'US8.2', sprint: 'Sprint 3', prio: 'Moyenne', pts: 5, e2e: ['A8.2a'], unit: ['B12'], note: 'under DEC-10' },
  { jira: 'SCRUM-43', story: 'US9.1', sprint: 'Bonus', prio: 'Basse', pts: 13, e2e: [], unit: [], fixedStatus: 'NOT IMPLEMENTED' },
  { jira: 'SCRUM-44', story: 'US9.2', sprint: 'Bonus', prio: 'Basse', pts: 8, e2e: [], unit: [], fixedStatus: 'NOT IMPLEMENTED' },
  { jira: 'SCRUM-45', story: 'US9.3', sprint: 'Bonus', prio: 'Basse', pts: 5, e2e: ['A9.3a', 'A9.3b'], unit: [], note: 'under DEC-07' },
  { jira: 'SCRUM-46', story: 'US9.4', sprint: 'Bonus', prio: 'Basse', pts: 8, e2e: [], unit: [], fixedStatus: 'NOT IMPLEMENTED' },
  { jira: 'SCRUM-47', story: 'US9.5', sprint: 'Bonus', prio: 'Basse', pts: 5, e2e: [], unit: [], fixedStatus: 'NOT IMPLEMENTED' },
  { jira: 'SCRUM-48', story: 'US9.6', sprint: 'Bonus', prio: 'Basse', pts: 8, e2e: [], unit: [], fixedStatus: 'NOT IMPLEMENTED' },
  { jira: 'SCRUM-49', story: 'NF1', sprint: 'Sprint 1', prio: 'Haute', pts: 5, e2e: ['SEC-MATRIX-client', 'SEC-MATRIX-gerant', 'SEC-MATRIX-agent_suivi', 'SEC-MATRIX-agent_paiement', 'NF1'], unit: [], simulated: true },
  { jira: 'SCRUM-50', story: 'NF2', sprint: 'Sprint 2', prio: 'Haute', pts: 5, e2e: ['NF2'], unit: ['NF2'], simulated: true },
  { jira: 'SCRUM-51', story: 'NF3', sprint: 'Sprint 1', prio: 'Moyenne', pts: 3, e2e: ['NF3'], unit: [] },
  { jira: 'SCRUM-52', story: 'NF4', sprint: 'Sprint 1', prio: 'Moyenne', pts: 3, e2e: ['NF4', 'C7'], unit: [], defect: 'DEF-003,DEF-004' },
  { jira: 'SCRUM-53', story: 'NF5', sprint: 'Sprint 1', prio: 'Haute', pts: 3, e2e: [], unit: ['B1', 'B12'], fixedStatus: 'HUMAN' },
  { jira: 'SCRUM-54', story: 'NF6', sprint: 'Sprint 1', prio: 'Moyenne', pts: 2, e2e: ['A5.3b', 'NF1'], unit: [] },
  { jira: 'SCRUM-55', story: 'NF7', sprint: 'Sprint 1', prio: 'Haute', pts: 3, e2e: ['DEMO-US2.1'], unit: [] },
];

const rows = ['jira,story_or_nf,sprint,priority,points,test_ids,unit_tests,result,evidence_path,defect_ids'];
const verdictCounts = {};
const failedTestsSummary = [];

for (const item of JIRA_MATRIX) {
  let result = '';
  if (item.fixedStatus) {
    result = item.fixedStatus;
  } else {
    let anyFail = false;
    let anyMissing = false;
    for (const id of item.e2e) {
      const matches = findE2EByPrefix(id);
      if (matches.length === 0) {
        anyMissing = true;
      } else {
        for (const m of matches) {
          if (m.status !== 'passed') {
            anyFail = true;
            failedTestsSummary.push(`${item.jira}(${item.story}): ${m.title} [${m.project}] -> ${m.status}`);
          }
        }
      }
    }
    for (const uid of item.unit) {
      const umatches = findUnitByPrefix(uid);
      if (umatches.length === 0) {
        anyMissing = true;
      } else {
        for (const um of umatches) {
          if (um.status !== 'passed') {
            anyFail = true;
            failedTestsSummary.push(`${item.jira}(${item.story}): unit ${um.title} -> ${um.status}`);
          }
        }
      }
    }
    if (anyFail) result = 'FAIL';
    else if (anyMissing) result = 'NOT RUN';
    else if (item.simulated) result = 'PARTIAL (simulated)';
    else result = item.note ? `PASS (${item.note})` : 'PASS';
  }

  const bucket = result.startsWith('PASS')
    ? 'PASS'
    : result.startsWith('PARTIAL')
      ? 'PARTIAL'
      : result;
  verdictCounts[bucket] = (verdictCounts[bucket] || 0) + 1;

  rows.push(
    [
      item.jira,
      item.story,
      item.sprint,
      item.prio,
      item.pts,
      `"${item.e2e.join(',')}"`,
      `"${item.unit.join(',')}"`,
      `"${result}"`,
      path.basename(pwPath),
      `"${item.defect || ''}"`,
    ].join(',')
  );
}

fs.writeFileSync('reports/traceability.csv', rows.join('\n') + '\n', 'utf8');

console.log('E2E_TOTAL_EXECUTIONS:', e2eResults.length);
console.log('E2E_PASSED:', e2eResults.filter((r) => r.status === 'passed').length);
console.log('E2E_FAILED:', e2eResults.filter((r) => r.status !== 'passed').length);
console.log('JIRA_VERDICT_COUNTS:', JSON.stringify(verdictCounts));
console.log('FAILED_ITEMS:');
for (const f of failedTestsSummary) console.log(' -', f);
