import type { Core } from '@strapi/strapi';
import fs from 'node:fs/promises';
import path from 'node:path';
import { buildAttendanceStatuses } from '../../../utils/attendance-record-status';
import { findStaffMemberAccess } from '../../../utils/staff-member';
import { localUploadFilePath, validateSignatureMediaRequest } from '../../../utils/signature-media';

type Actor = { userId: number; accountType?: string };
type QueryInput = {
  programDocumentId?: unknown;
  courseDocumentId?: unknown;
  lectureDocumentId?: unknown;
  page?: unknown;
  pageSize?: unknown;
};
type Page = { page: number; pageSize: number; offset: number };
type Student = {
  id: number;
  documentId?: string;
  studentNumber: string;
  studentFullName?: string | null;
  studentEnrollmentState?: string;
  studentSignature?: { id?: number } | null;
};
type Course = {
  id: number;
  documentId?: string;
  courseCode?: string;
  courseTitle?: string;
  courseProgram?: { documentId?: string; programName?: string; programCode?: string } | null;
  courseStudents?: Student[];
};
type Lecture = {
  id: number;
  documentId: string;
  lectureNumber: number;
  lectureCode?: string | null;
  lectureTitle?: string | null;
  lectureDate: string;
  lectureCourse?: Course | null;
  lectureLecturer?: { staffMemberFullName?: string } | null;
  lectureRoom?: { roomName?: string } | null;
  lectureBranch?: { branchName?: string } | null;
};
type AttendanceRecord = {
  attendanceRecordLecture?: { id?: number } | null;
  attendanceRecordStudent?: { id?: number } | null;
  attendanceRecordOutcome?: string;
  attendanceRecordAbsenceReason?: string | null;
};
type AbsenceReason = {
  absenceReasonLecture?: { id?: number } | null;
  absenceReasonStudent?: { id?: number } | null;
  absenceReasonText?: string;
};

function documentId(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const normalized = value.trim();
  return normalized.length > 0 && normalized.length <= 128 ? normalized : undefined;
}

function positiveInteger(value: unknown): number | undefined {
  const parsed = typeof value === 'string' && value.trim() ? Number(value) : value;
  return typeof parsed === 'number' && Number.isSafeInteger(parsed) && parsed > 0
    ? parsed
    : undefined;
}

function pageFromQuery(query: QueryInput = {}): Page | undefined {
  const page = query.page === undefined ? 1 : positiveInteger(query.page);
  const pageSize = query.pageSize === undefined ? 25 : positiveInteger(query.pageSize);
  if (page === undefined || pageSize === undefined || pageSize > 100) return undefined;
  const offset = (page - 1) * pageSize;
  if (!Number.isSafeInteger(offset) || offset > 10_000) return undefined;
  return { page, pageSize, offset };
}

function hasValue(value: unknown): boolean {
  return value !== undefined && value !== null && value !== '';
}

function relationId(value: { id?: number } | null | undefined): number | undefined {
  return typeof value?.id === 'number' && Number.isSafeInteger(value.id)
    ? value.id
    : undefined;
}

function lectureView(
  lecture: Lecture,
  records: AttendanceRecord[],
  absenceReasons: AbsenceReason[],
  includeSignatures: boolean,
) {
  const course = lecture.lectureCourse;
  const roster = (course?.courseStudents ?? []).filter(
    (student) => student.studentEnrollmentState === 'complete',
  );
  const lectureRecords = records.filter(
    (record) =>
      relationId(record.attendanceRecordStudent) !== undefined &&
      roster.some((student) => student.id === relationId(record.attendanceRecordStudent)),
  );
  const lectureReasons = absenceReasons.filter(
    (reason) =>
      relationId(reason.absenceReasonStudent) !== undefined &&
      roster.some((student) => student.id === relationId(reason.absenceReasonStudent)),
  );

  return {
    lecture: {
      documentId: lecture.documentId,
      number: lecture.lectureNumber,
      code: lecture.lectureCode ?? null,
      title: lecture.lectureTitle ?? null,
      date: lecture.lectureDate,
      course: course
        ? {
            documentId: course.documentId,
            code: course.courseCode,
            title: course.courseTitle,
            program: course.courseProgram
              ? {
                  documentId: course.courseProgram.documentId,
                  name: course.courseProgram.programName,
                  code: course.courseProgram.programCode,
                }
              : null,
          }
        : null,
      lecturerName: lecture.lectureLecturer?.staffMemberFullName ?? null,
      roomName: lecture.lectureRoom?.roomName ?? null,
      branchName: lecture.lectureBranch?.branchName ?? null,
    },
    students: buildAttendanceStatuses(roster, lectureRecords, lectureReasons, includeSignatures),
  };
}

export default ({ strapi }: { strapi: Core.Strapi }) => {
  const lectureQuery = strapi.db.query('api::lecture.lecture');
  const recordQuery = strapi.db.query('api::attendance-record.attendance-record');
  const reasonQuery = strapi.db.query('api::absence-reason.absence-reason');
  const studentQuery = strapi.db.query('api::student.student');

  async function loadLectureRows(
    lectures: Lecture[],
    includeSignatures: boolean,
  ) {
    if (lectures.length === 0) return [];
    const lectureIds = lectures.map((lecture) => lecture.id);
    const [records, reasons] = await Promise.all([
      recordQuery.findMany({
        where: { attendanceRecordLecture: { id: { $in: lectureIds } } },
        select: ['attendanceRecordOutcome', 'attendanceRecordAbsenceReason'],
        populate: {
          attendanceRecordLecture: { select: ['id'] },
          attendanceRecordStudent: { select: ['id'] },
        },
      }) as Promise<AttendanceRecord[]>,
      reasonQuery.findMany({
        where: { absenceReasonLecture: { id: { $in: lectureIds } } },
        select: ['absenceReasonText'],
        populate: {
          absenceReasonLecture: { select: ['id'] },
          absenceReasonStudent: { select: ['id'] },
        },
      }) as Promise<AbsenceReason[]>,
    ]);

    return lectures.map((lecture) =>
      lectureView(
        lecture,
        records.filter((record) => relationId(record.attendanceRecordLecture) === lecture.id),
        reasons.filter((reason) => relationId(reason.absenceReasonLecture) === lecture.id),
        includeSignatures,
      ),
    );
  }

  async function lecturePopulate(includeSignatures: boolean) {
    return {
      lectureCourse: {
        select: ['id', 'documentId', 'courseCode', 'courseTitle'],
        populate: {
          courseProgram: {
            select: ['documentId', 'programName', 'programCode'],
          },
          courseStudents: {
            select: [
              'id',
              'documentId',
              'studentNumber',
              'studentFullName',
              'studentEnrollmentState',
            ],
            ...(includeSignatures
              ? { populate: { studentSignature: { select: ['id'] } } }
              : {}),
          },
        },
      },
      lectureLecturer: { select: ['staffMemberFullName'] },
      lectureRoom: { select: ['roomName'] },
      lectureBranch: { select: ['branchName'] },
    };
  }

  async function readLectureRecords(
    actor: Actor,
    query: QueryInput,
    includeSignatures: boolean,
  ) {
    const page = pageFromQuery(query);
    if (!page) return { errorCode: 'INVALID_PAGINATION' };

    const programDocumentId = documentId(query.programDocumentId);
    const courseDocumentId = documentId(query.courseDocumentId);
    const lectureDocumentId = documentId(query.lectureDocumentId);
    if (
      (hasValue(query.programDocumentId) && !programDocumentId) ||
      (hasValue(query.courseDocumentId) && !courseDocumentId) ||
      (hasValue(query.lectureDocumentId) && !lectureDocumentId)
    ) {
      return { errorCode: 'INVALID_FILTER' };
    }
    if (!programDocumentId && !courseDocumentId && !lectureDocumentId) {
      return { errorCode: 'RECORD_FILTER_REQUIRED' };
    }

    const where: Record<string, unknown> = {};
    if (lectureDocumentId) where.documentId = lectureDocumentId;
    if (programDocumentId || courseDocumentId) {
      const courseFilter: Record<string, unknown> = {};
      if (courseDocumentId) courseFilter.documentId = courseDocumentId;
      if (programDocumentId) {
        courseFilter.courseProgram = { documentId: programDocumentId };
      }
      where.lectureCourse = courseFilter;
    }

    if (actor.accountType !== 'appAdmin') {
      const access = await findStaffMemberAccess(strapi, actor.userId);
      if (!access?.isLecturer) return { errorCode: 'FORBIDDEN' };
      where.lectureLecturer = { id: access.id };
    }

    const lectures = (await lectureQuery.findMany({
      where,
      orderBy: { lectureDate: 'desc', lectureNumber: 'asc' },
      offset: page.offset,
      limit: page.pageSize,
      populate: await lecturePopulate(includeSignatures),
    })) as Lecture[];
    const data = await loadLectureRows(lectures, includeSignatures);
    return {
      data,
      meta: {
        pagination: {
          page: page.page,
          pageSize: page.pageSize,
          hasMore: lectures.length === page.pageSize,
        },
      },
    };
  }

  async function missedLectures(input: Actor & { query?: QueryInput }) {
    const query = input.query ?? {};
    const page = pageFromQuery(query);
    if (!page) return { errorCode: 'INVALID_PAGINATION' };
    const student = await studentQuery.findOne({
      where: { studentUser: { id: input.userId } },
      select: [
        'id',
        'documentId',
        'studentNumber',
        'studentFullName',
        'studentEnrollmentState',
      ],
      populate: { studentCourses: { select: ['id'] } },
    });
    if (!student || student.studentEnrollmentState !== 'complete') {
      return { errorCode: 'STUDENT_NOT_FOUND' };
    }
    const courseIds = (student.studentCourses ?? [])
      .map((course: { id?: number }) => course.id)
      .filter((id: number | undefined): id is number => Number.isSafeInteger(id) && (id ?? 0) > 0);
    if (courseIds.length === 0) {
      return {
        data: [],
        meta: {
          pagination: { page: page.page, pageSize: page.pageSize, hasMore: false },
        },
      };
    }

    const where = {
      lectureSessionState: 'closed',
      lectureCourse: { id: { $in: courseIds } },
    };
    const pageSize = 100;
    const wantedMissedCount = page.offset + page.pageSize + 1;
    const missedViews: ReturnType<typeof lectureView>[] = [];
    let scanOffset = 0;
    while (missedViews.length < wantedMissedCount) {
      const lectures = (await lectureQuery.findMany({
        where,
        orderBy: { lectureDate: 'desc', lectureNumber: 'asc' },
        offset: scanOffset,
        limit: pageSize,
        populate: await lecturePopulate(false),
      })) as Lecture[];
      if (lectures.length === 0) break;

      const lectureIds = lectures.map((lecture) => lecture.id);
      const [records, reasons] = await Promise.all([
        recordQuery.findMany({
          where: {
            attendanceRecordLecture: { id: { $in: lectureIds } },
            attendanceRecordStudent: { id: student.id },
          },
          select: ['attendanceRecordOutcome', 'attendanceRecordAbsenceReason'],
          populate: {
            attendanceRecordLecture: { select: ['id'] },
            attendanceRecordStudent: { select: ['id'] },
          },
        }) as Promise<AttendanceRecord[]>,
        reasonQuery.findMany({
          where: {
            absenceReasonLecture: { id: { $in: lectureIds } },
            absenceReasonStudent: { id: student.id },
          },
          select: ['absenceReasonText'],
          populate: {
            absenceReasonLecture: { select: ['id'] },
            absenceReasonStudent: { select: ['id'] },
          },
        }) as Promise<AbsenceReason[]>,
      ]);

      missedViews.push(
        ...lectures
          .map((lecture) =>
            lectureView(
              {
                ...lecture,
                lectureCourse: lecture.lectureCourse
                  ? { ...lecture.lectureCourse, courseStudents: [student as Student] }
                  : null,
              },
              records.filter(
                (record) => relationId(record.attendanceRecordLecture) === lecture.id,
              ),
              reasons.filter((reason) => relationId(reason.absenceReasonLecture) === lecture.id),
              false,
            ),
          )
          .filter((view) => view.students[0]?.status !== 'present'),
      );
      scanOffset += lectures.length;
      if (lectures.length < pageSize) break;
    }

    const data = missedViews.slice(page.offset, page.offset + page.pageSize);
    return {
      data,
      meta: {
        pagination: {
          page: page.page,
          pageSize: page.pageSize,
          hasMore: missedViews.length > page.offset + page.pageSize,
        },
      },
    };
  }

  async function signatureMedia(input: Actor & {
    signatureId: unknown;
    lectureDocumentId: unknown;
    studentDocumentId: unknown;
  }) {
    const request = validateSignatureMediaRequest(input);
    if (!request) return { errorCode: 'INVALID_SIGNATURE_REQUEST' };

    let lecturerId: number | undefined;
    if (input.accountType !== 'appAdmin') {
      const access = await findStaffMemberAccess(strapi, input.userId);
      if (!access?.isLecturer) return { errorCode: 'FORBIDDEN' };
      lecturerId = access.id;
    }

    const lecture = await lectureQuery.findOne({
      where: {
        documentId: request.lectureDocumentId,
        ...(input.accountType !== 'appAdmin'
          ? { lectureLecturer: { id: lecturerId } }
          : {}),
      },
      populate: {
        lectureCourse: {
          populate: {
            courseStudents: {
              populate: { studentSignature: { select: ['id'] } },
              select: ['id', 'documentId', 'studentSignature'],
            },
          },
        },
      },
    }) as {
      lectureCourse?: {
        courseStudents?: Array<{
          id: number;
          documentId?: string;
          studentSignature?: { id?: number } | null;
        }>;
      } | null;
    } | null;
    if (!lecture) return { errorCode: 'FORBIDDEN' };

    const student = (lecture.lectureCourse?.courseStudents ?? []).find(
      (candidate) =>
        candidate.documentId === request.studentDocumentId &&
        candidate.studentSignature?.id === request.signatureId,
    );
    if (!student) return { errorCode: 'FORBIDDEN' };

    const file = await strapi.db.query('plugin::upload.file').findOne({
      where: { id: request.signatureId },
      select: ['id', 'mime', 'url'],
    }) as { mime?: unknown; url?: unknown } | null;
    if (!file || typeof file.mime !== 'string' || !file.mime.startsWith('image/')) {
      return { errorCode: 'SIGNATURE_NOT_FOUND' };
    }
    const strapiDirs = (strapi as unknown as { dirs?: { public?: string } }).dirs;
    const publicDirectory = strapiDirs?.public ?? path.join(process.cwd(), 'public');
    const filePath = localUploadFilePath(publicDirectory, file.url);
    if (!filePath) return { errorCode: 'SIGNATURE_NOT_LOCAL' };

    try {
      const bytes = await fs.readFile(filePath);
      return { mime: file.mime, bytes };
    } catch {
      return { errorCode: 'SIGNATURE_NOT_FOUND' };
    }
  }

  return {
    listLectureRecords(input: Actor & { query: QueryInput }) {
      return readLectureRecords(input, input.query, false);
    },
    printableLectureRecords(input: Actor & { query: QueryInput }) {
      return readLectureRecords(input, input.query, true);
    },
    missedLectures,
    signatureMedia,
  };
};
