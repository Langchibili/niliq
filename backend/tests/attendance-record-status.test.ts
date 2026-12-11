import assert from 'node:assert/strict';
import test from 'node:test';
import { buildAttendanceStatuses } from '../src/utils/attendance-record-status.ts';

const students = [
  { id: 1, studentNumber: 'S1', studentFullName: 'Student One', studentSignature: { id: 101 } },
  { id: 2, studentNumber: 'S2', studentFullName: 'Student Two', studentSignature: { id: 102 } },
  { id: 3, studentNumber: 'S3', studentFullName: 'Student Three' },
  { id: 4, studentNumber: 'S4', studentFullName: 'Student Four' },
];

test('record summary reports present and both absence states', () => {
  const rows = buildAttendanceStatuses(
    students,
    [
      { attendanceRecordStudent: { id: 1 }, attendanceRecordOutcome: 'present' },
      {
        attendanceRecordStudent: { id: 2 },
        attendanceRecordOutcome: 'absent',
        attendanceRecordAbsenceReason: ' Legacy reason ',
      },
    ],
    [{ absenceReasonStudent: { id: 3 }, absenceReasonText: '  Illness  ' }],
  );

  assert.deepEqual(
    rows.map(({ status, absenceReason }) => ({ status, absenceReason })),
    [
      { status: 'present', absenceReason: undefined },
      { status: 'absent_with_reason', absenceReason: 'Legacy reason' },
      { status: 'absent_with_reason', absenceReason: 'Illness' },
      { status: 'absent_without_reason', absenceReason: undefined },
    ],
  );
});

test('signature references are included only in printable summaries', () => {
  const ordinary = buildAttendanceStatuses([students[0]], [], []);
  const printable = buildAttendanceStatuses([students[0]], [], [], true);

  assert.equal('signatureReference' in ordinary[0], false);
  assert.deepEqual(printable[0].signatureReference, { id: 101 });
});
