type Student = {
  id: number;
  documentId?: string;
  studentNumber: string;
  studentFullName?: string | null;
  studentSignature?: { id?: number } | null;
};

type AttendanceRecord = {
  attendanceRecordStudent?: { id?: number } | null;
  attendanceRecordOutcome?: string;
  attendanceRecordAbsenceReason?: string | null;
};

type AbsenceReason = {
  absenceReasonStudent?: { id?: number } | null;
  absenceReasonText?: string;
};

export type AttendanceStatusRow = {
  student: {
    documentId?: string;
    studentNumber: string;
    fullName?: string | null;
  };
  status: 'present' | 'absent_with_reason' | 'absent_without_reason';
  absenceReason?: string;
  signatureReference?: { id: number };
};

function relationId(value: { id?: number } | null | undefined): number | undefined {
  return typeof value?.id === 'number' && Number.isSafeInteger(value.id)
    ? value.id
    : undefined;
}

export function buildAttendanceStatuses(
  students: Student[],
  records: AttendanceRecord[],
  absenceReasons: AbsenceReason[],
  includeSignatures = false,
): AttendanceStatusRow[] {
  const recordByStudent = new Map<number, AttendanceRecord>();
  for (const record of records) {
    const studentId = relationId(record.attendanceRecordStudent);
    if (studentId === undefined) continue;
    const previous = recordByStudent.get(studentId);
    if (previous?.attendanceRecordOutcome !== 'present') {
      recordByStudent.set(studentId, record);
    }
  }

  const reasonByStudent = new Map<number, string>();
  for (const reason of absenceReasons) {
    const studentId = relationId(reason.absenceReasonStudent);
    const text = reason.absenceReasonText?.trim();
    if (studentId !== undefined && text) reasonByStudent.set(studentId, text);
  }

  return students.map((student) => {
    const record = recordByStudent.get(student.id);
    const reason =
      reasonByStudent.get(student.id) ?? record?.attendanceRecordAbsenceReason?.trim();
    const status =
      record?.attendanceRecordOutcome === 'present'
        ? 'present'
        : reason
          ? 'absent_with_reason'
          : 'absent_without_reason';
    const signatureId = student.studentSignature?.id;

    return {
      student: {
        ...(student.documentId ? { documentId: student.documentId } : {}),
        studentNumber: student.studentNumber,
        fullName: student.studentFullName,
      },
      status,
      ...(status === 'absent_with_reason' && reason ? { absenceReason: reason } : {}),
      ...(includeSignatures && signatureId && Number.isSafeInteger(signatureId)
        ? { signatureReference: { id: signatureId } }
        : {}),
    };
  });
}
