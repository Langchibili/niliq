import assert from 'node:assert/strict';
import test from 'node:test';

const { default: createRecordsService } = await import('../src/api/records/services/records.ts');

function makeService() {
  const students = [
    {
      id: 1,
      documentId: 'student-1',
      studentNumber: 'S1',
      studentFullName: 'Student One',
      studentEnrollmentState: 'complete',
      studentSignature: { id: 101 },
    },
    {
      id: 2,
      documentId: 'student-2',
      studentNumber: 'S2',
      studentFullName: 'Student Two',
      studentEnrollmentState: 'complete',
      studentSignature: { id: 102 },
    },
  ];
  const course = {
    id: 30,
    documentId: 'course-1',
    courseCode: 'CS1',
    courseTitle: 'Computer Science',
    courseProgram: {
      documentId: 'program-1',
      programName: 'Computing',
      programCode: 'CMP',
    },
    courseStudents: students,
  };
  const lectures = [1, 2, 3].map((id) => ({
    id,
    documentId: `lecture-${id}`,
    lectureNumber: id,
    lectureDate: `2026-01-0${id}`,
    lectureSessionState: 'closed',
    lectureCourse: course,
    lectureLecturer: { staffMemberFullName: 'Lecturer One' },
    lectureRoom: { roomName: 'Room 1' },
    lectureBranch: { branchName: 'Main Campus' },
  }));
  const records = [
    {
      attendanceRecordLecture: { id: 1 },
      attendanceRecordStudent: { id: 1 },
      attendanceRecordOutcome: 'present',
    },
    {
      attendanceRecordLecture: { id: 2 },
      attendanceRecordStudent: { id: 2 },
      attendanceRecordOutcome: 'absent',
    },
    {
      attendanceRecordLecture: { id: 3 },
      attendanceRecordStudent: { id: 2 },
      attendanceRecordOutcome: 'present',
    },
  ];
  const absenceReasons = [
    {
      absenceReasonLecture: { id: 2 },
      absenceReasonStudent: { id: 2 },
      absenceReasonText: 'Illness',
    },
  ];
  let lectureQueryOptions;
  const query = {
    'api::lecture.lecture': {
      findMany: async (options) => {
        lectureQueryOptions = options;
        if (options.where.documentId) {
          return lectures.filter((lecture) => lecture.documentId === options.where.documentId);
        }
        return lectures.slice(options.offset, options.offset + options.limit);
      },
    },
    'api::attendance-record.attendance-record': {
      findMany: async (options) => {
        const ids = options.where.attendanceRecordLecture.id.$in;
        return records.filter(
          (record) =>
            ids.includes(record.attendanceRecordLecture.id) &&
            (!options.where.attendanceRecordStudent ||
              record.attendanceRecordStudent.id === options.where.attendanceRecordStudent.id),
        );
      },
    },
    'api::absence-reason.absence-reason': {
      findMany: async (options) => {
        const ids = options.where.absenceReasonLecture.id.$in;
        return absenceReasons.filter(
          (reason) =>
            ids.includes(reason.absenceReasonLecture.id) &&
            (!options.where.absenceReasonStudent ||
              reason.absenceReasonStudent.id === options.where.absenceReasonStudent.id),
        );
      },
    },
    'api::student.student': {
      findOne: async () => ({
        ...students[1],
        studentCourses: [{ id: course.id }],
      }),
    },
    'api::staff-member.staff-member': {
      findOne: async () => ({
        id: 20,
        staffMemberIsLecturer: true,
        staffMemberIsAppAdmin: false,
      }),
    },
  };
  const service = createRecordsService({
    strapi: { db: { query: (uid) => query[uid] } },
  });
  return { service, getLectureQueryOptions: () => lectureQueryOptions, records };
}

test('lecturer record listing is scoped and reports all three attendance states', async () => {
  const { service, getLectureQueryOptions } = makeService();
  const result = await service.listLectureRecords({
    userId: 5,
    accountType: 'lecturer',
    query: { programDocumentId: 'program-1' },
  });

  assert.equal(getLectureQueryOptions().where.lectureLecturer.id, 20);
  assert.equal(result.data.length, 3);
  assert.deepEqual(
    result.data[0].students.map(({ status }) => status),
    ['present', 'absent_without_reason'],
  );
  assert.deepEqual(
    result.data[1].students.map(({ status, absenceReason }) => ({ status, absenceReason })),
    [
      { status: 'absent_without_reason', absenceReason: undefined },
      { status: 'absent_with_reason', absenceReason: 'Illness' },
    ],
  );
});

test('print output includes signature references while regular records do not', async () => {
  const { service } = makeService();
  const input = {
    userId: 5,
    accountType: 'appAdmin',
    query: { lectureDocumentId: 'lecture-1' },
  };
  const regular = await service.listLectureRecords(input);
  const printable = await service.printableLectureRecords(input);

  assert.equal('signatureReference' in regular.data[0].students[0], false);
  assert.deepEqual(printable.data[0].students[0].signatureReference, { id: 101 });
});

test('student missed-lecture results exclude attended lectures and retain reason status', async () => {
  const { service } = makeService();
  const result = await service.missedLectures({
    userId: 6,
    accountType: 'student',
    query: {},
  });

  assert.deepEqual(
    result.data.map((view) => ({
      lecture: view.lecture.documentId,
      status: view.students[0].status,
      reason: view.students[0].absenceReason,
    })),
    [
      { lecture: 'lecture-1', status: 'absent_without_reason', reason: undefined },
      { lecture: 'lecture-2', status: 'absent_with_reason', reason: 'Illness' },
    ],
  );
});

test('missed-lecture pagination counts missed results rather than raw lecture rows', async () => {
  const { service, records } = makeService();
  records.push({
    attendanceRecordLecture: { id: 1 },
    attendanceRecordStudent: { id: 2 },
    attendanceRecordOutcome: 'present',
  });

  const firstPage = await service.missedLectures({
    userId: 6,
    accountType: 'student',
    query: { page: 1, pageSize: 1 },
  });
  const secondPage = await service.missedLectures({
    userId: 6,
    accountType: 'student',
    query: { page: 2, pageSize: 1 },
  });

  assert.deepEqual(firstPage.data.map((view) => view.lecture.documentId), ['lecture-2']);
  assert.equal(firstPage.meta.pagination.hasMore, false);
  assert.deepEqual(secondPage.data, []);
});

test('record listing rejects missing or malformed filters', async () => {
  const { service } = makeService();
  const missing = await service.listLectureRecords({
    userId: 5,
    accountType: 'appAdmin',
    query: {},
  });
  const invalid = await service.listLectureRecords({
    userId: 5,
    accountType: 'appAdmin',
    query: { lectureDocumentId: ' ' },
  });

  assert.deepEqual(missing, { errorCode: 'RECORD_FILTER_REQUIRED' });
  assert.deepEqual(invalid, { errorCode: 'INVALID_FILTER' });
});

test('record pagination rejects unsafe or excessively deep offsets', async () => {
  const { service } = makeService();
  const unsafe = await service.listLectureRecords({
    userId: 5,
    accountType: 'appAdmin',
    query: { lectureDocumentId: 'lecture-1', page: Number.MAX_SAFE_INTEGER, pageSize: 100 },
  });
  const tooDeep = await service.listLectureRecords({
    userId: 5,
    accountType: 'appAdmin',
    query: { lectureDocumentId: 'lecture-1', page: 102, pageSize: 100 },
  });

  assert.deepEqual(unsafe, { errorCode: 'INVALID_PAGINATION' });
  assert.deepEqual(tooDeep, { errorCode: 'INVALID_PAGINATION' });
});
