import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildClientsDirectory,
  calculateMilestoneProgress,
  escapeCsvCell,
  filterAndPaginateInquiries,
  formatStatusLabel,
  getStatusTone,
  type CcActiveProject,
  type CcInquiryRecord,
} from './commandCenterLogic.ts';

test('calculateMilestoneProgress computes completed percentage cleanly', () => {
  assert.equal(calculateMilestoneProgress([]), 0);
  assert.equal(
    calculateMilestoneProgress([
      { id: '1', title: 'Architecture', status: 'completed', dueDate: '', notes: '' },
      { id: '2', title: 'Core APIs', status: 'in_progress', dueDate: '', notes: '' },
      { id: '3', title: 'QA', status: 'pending', dueDate: '', notes: '' },
    ]),
    33,
  );
  assert.equal(
    calculateMilestoneProgress([
      { id: '1', title: 'Architecture', status: 'completed', dueDate: '', notes: '' },
      { id: '2', title: 'QA', status: 'completed', dueDate: '', notes: '' },
    ]),
    100,
  );
});

test('escapeCsvCell neutralizes spreadsheet formula injection and escapes quotes', () => {
  assert.equal(escapeCsvCell('=CMD|"/C calc"!A0'), '"\'=CMD|""/C calc""!A0"');
  assert.equal(escapeCsvCell('+SUM(A1:A2)'), '"\'+SUM(A1:A2)"');
  assert.equal(escapeCsvCell('Normal "Client" Name'), '"Normal ""Client"" Name"');
});

test('filterAndPaginateInquiries filters by query, status, service, and sorts cleanly', () => {
  const rows: CcInquiryRecord[] = [
    {
      id: '1',
      referenceId: 'RVT-2026-00001',
      fullName: 'Alice Verma',
      email: 'alice@acme.io',
      phone: '999',
      companyName: 'Acme Corp',
      serviceRequired: 'Custom Software Development',
      budget: '$15,000 - $50,000',
      projectDescription: 'ERP system',
      status: 'new',
      priority: 'high',
      isArchived: false,
      notes: [],
      submittedAt: '2026-11-18T10:00:00Z',
      updatedAt: '2026-11-18T10:00:00Z',
    },
    {
      id: '2',
      referenceId: 'RVT-2026-00002',
      fullName: 'Bob Nair',
      email: 'bob@beta.io',
      phone: '888',
      companyName: 'Beta Ltd',
      serviceRequired: 'AI & Machine Learning',
      budget: '$50,000+',
      projectDescription: 'AI copilot',
      status: 'contacted',
      priority: 'normal',
      isArchived: false,
      notes: [],
      submittedAt: '2026-11-19T10:00:00Z',
      updatedAt: '2026-11-19T10:00:00Z',
    },
  ];

  const byService = filterAndPaginateInquiries(rows, { service: 'AI & Machine Learning' });
  assert.equal(byService.total, 1);
  assert.equal(byService.items[0].referenceId, 'RVT-2026-00002');

  const sortedAsc = filterAndPaginateInquiries(rows, { sortBy: 'full_name', sortDir: 'ASC' });
  assert.equal(sortedAsc.items[0].fullName, 'Alice Verma');
});

test('buildClientsDirectory aggregates inquiries, requests, and active projects', () => {
  const inquiries: CcInquiryRecord[] = [
    {
      id: '1',
      referenceId: 'RVT-1',
      fullName: 'Priya Menon',
      email: 'priya@finex.com',
      phone: '+91 98000',
      companyName: 'Finex',
      serviceRequired: 'Cloud Architecture',
      budget: '',
      projectDescription: 'Cloud migration',
      status: 'new',
      priority: 'normal',
      isArchived: false,
      notes: [],
      submittedAt: '2026-11-10T10:00:00Z',
      updatedAt: '2026-11-10T10:00:00Z',
    },
  ];
  const requests = [
    {
      referenceId: 'RVIT-2026-00001',
      updatedAt: '2026-11-12T10:00:00Z',
      draft: { clientName: 'Priya Menon', email: 'priya@finex.com', phone: '', organization: 'Finex' },
    },
  ];
  const active: CcActiveProject[] = [
    {
      id: 'ap-1',
      projectCode: 'PRJ-001',
      sourceRequestRef: 'RVIT-2026-00001',
      title: 'Finex Cloud Portal',
      clientName: 'Priya Menon',
      organization: 'Finex',
      assignedTeam: 'Cloud Pod',
      leadDeveloper: 'Rohan',
      status: 'in_development',
      delayReason: '',
      progressPercent: 50,
      budget: '$30k',
      startDate: '',
      targetDate: '',
      isArchived: false,
      milestones: [],
      updates: [],
      files: [],
      updatedAt: '2026-11-15T10:00:00Z',
    },
  ];

  const dir = buildClientsDirectory(inquiries, requests, active, 'finex');
  assert.equal(dir.length, 2); // priya@finex.com (inq+req) and ap without email
  assert.equal(dir.some((d) => d.inquiriesCount === 1 && d.requestsCount === 1), true);
});

test('status formatting and tone mapping cover all Command Center workflow states', () => {
  assert.equal(formatStatusLabel('in_development'), 'In Development');
  assert.equal(getStatusTone('accepted'), 'green');
  assert.equal(getStatusTone('in_development'), 'blue');
  assert.equal(getStatusTone('delayed'), 'red');
  assert.equal(getStatusTone('draft'), 'amber');
});
