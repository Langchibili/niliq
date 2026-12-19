"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { apiRequest, apiRequestBlob } from "../lib/api-client.mjs";
import { accountRoles, unwrapData } from "../lib/session.mjs";
import SiteShell from "./site-shell";
import { useSession } from "./session-provider";

function rowsFrom(payload) {
  const rows = unwrapData(payload);
  return Array.isArray(rows)
    ? rows.map((row) => ({ ...row, ...(row?.attributes ?? {}) }))
    : [];
}

function relationRow(value) {
  const row = value?.data ?? value;
  return row?.attributes ? { ...row, ...row.attributes } : row;
}

function statusDetails(record) {
  const status =
    record.status ??
    record.attendanceRecordStatus ??
    record.attendanceRecordOutcome ??
    record.outcome;
  if (status === "present") return { label: "Present", className: "status-present" };
  if (status === "absent_with_reason") {
    return { label: "Absent · reason provided", className: "status-with-reason" };
  }
  return { label: "Absent · no reason", className: "status-no-reason" };
}

function displayName(record) {
  const student = record.student?.data ?? record.student;
  const profile = student?.attributes ? { ...student, ...student.attributes } : student;
  return (
    record.studentFullName ??
    record.fullName ??
    profile?.studentFullName ??
    profile?.fullName ??
    "Student"
  );
}

function studentNumber(record) {
  const student = record.student?.data ?? record.student;
  const profile = student?.attributes ? { ...student, ...student.attributes } : student;
  return (
    record.studentNumber ??
    profile?.studentNumber ??
    record.studentId ??
    ""
  );
}

export default function AttendanceBrowser() {
  const { session } = useSession();
  const token = session?.token;
  const canView = accountRoles(session?.user).some((role) => ["lecturer", "appAdmin"].includes(role));
  const [programs, setPrograms] = useState([]);
  const [courses, setCourses] = useState([]);
  const [lectures, setLectures] = useState([]);
  const [records, setRecords] = useState([]);
  const [programId, setProgramId] = useState("");
  const [courseId, setCourseId] = useState("");
  const [lectureId, setLectureId] = useState("");
  const [loading, setLoading] = useState(true);
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [error, setError] = useState("");
  const [signatureUrls, setSignatureUrls] = useState({});
  const activeLectureId = useRef(lectureId);
  const recordsRequestId = useRef(0);
  activeLectureId.current = lectureId;

  useEffect(() => {
    if (!token || !lectureId || records.length === 0) {
      setSignatureUrls({});
      return undefined;
    }
    let active = true;
    const objectUrls = [];
    Promise.all(records.map(async (record) => {
      const reference = record.signatureReference?.data ?? record.signatureReference;
      const signatureId = reference?.id ?? record.signatureReferenceId;
      const student = record.student?.data ?? record.student;
      const profile = student?.attributes ? { ...student, ...student.attributes } : student;
      const studentDocumentId =
        record.studentDocumentId ??
        profile?.documentId ??
        profile?.studentDocumentId ??
        record.student?.documentId;
      if (!Number.isSafeInteger(Number(signatureId)) || !studentDocumentId) return null;
      try {
        const blob = await apiRequestBlob(`/api/records/signatures/${Number(signatureId)}`, {
          token,
          query: {
            lectureDocumentId: lectureId,
            studentDocumentId: String(studentDocumentId),
          },
        });
        const objectUrl = URL.createObjectURL(blob);
        objectUrls.push(objectUrl);
        return [record.documentId || `${studentDocumentId}-${signatureId}`, objectUrl];
      } catch {
        return null;
      }
    })).then((entries) => {
      if (!active) {
        objectUrls.forEach((objectUrl) => URL.revokeObjectURL(objectUrl));
        return;
      }
      setSignatureUrls(Object.fromEntries(entries.filter(Boolean)));
    });
    return () => {
      active = false;
      objectUrls.forEach((objectUrl) => URL.revokeObjectURL(objectUrl));
    };
  }, [lectureId, records, token]);

  const loadAllRecords = useCallback(async (path, requestedLectureId) => {
    const allRecords = [];
    let page = 1;
    let pageCount = 1;
    do {
      const response = await apiRequest(path, {
        token,
        query: {
          lectureDocumentId: requestedLectureId,
          page,
          pageSize: 100,
        },
      });
      allRecords.push(...rowsFrom(response));
      const payload = unwrapData(response);
      const pagination =
        response?.meta?.pagination ??
        response?.pagination ??
        payload?.meta?.pagination ??
        payload?.pagination;
      if (pagination?.pageCount !== undefined) {
        pageCount = Number(pagination.pageCount);
      } else if (pagination?.total !== undefined && pagination?.pageSize) {
        pageCount = Math.ceil(Number(pagination.total) / Number(pagination.pageSize));
      } else if (allRecords.length >= 100) {
        throw new Error("The attendance response did not include pagination details. Refusing to print an incomplete roster.");
      }
      if (pageCount === 0) return allRecords;
      if (!Number.isInteger(pageCount) || pageCount < 1 || pageCount > 101) {
        throw new Error("The attendance roster exceeds the supported 10,000-record page range.");
      }
      page += 1;
    } while (page <= pageCount);
    return allRecords;
  }, [token]);

  useEffect(() => {
    if (!canView) {
      setLoading(false);
      return undefined;
    }
    let active = true;
    apiRequest("/api/courses", {
      token,
      query: {
        "pagination[page]": 1,
        "pagination[pageSize]": 100,
        "populate[courseProgram]": true,
      },
    })
      .then((response) => {
        if (!active) return;
        const loadedCourses = rowsFrom(response).map((course) => ({
          ...course,
          courseProgram: relationRow(course.courseProgram),
        }));
        const programMap = new Map();
        for (const course of loadedCourses) {
          const program = course.courseProgram;
          if (program?.documentId) programMap.set(program.documentId, program);
        }
        setCourses(loadedCourses);
        setPrograms([...programMap.values()]);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || "Programs could not be loaded.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [canView, token]);

  const programCourses = useMemo(
    () => courses.filter((course) => course.courseProgram?.documentId === programId),
    [courses, programId],
  );

  useEffect(() => {
    if (!courseId) {
      setLectures([]);
      setLectureId("");
      setRecords([]);
      return;
    }
    let active = true;
    apiRequest("/api/lectures", {
      token,
      query: {
        "filters[lectureCourse][documentId][$eq]": courseId,
        "pagination[page]": 1,
        "pagination[pageSize]": 100,
      },
    })
      .then((response) => {
        if (active) setLectures(rowsFrom(response));
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || "Lectures could not be loaded.");
      });
    return () => {
      active = false;
    };
  }, [courseId, token]);

  const selectedLecture = useMemo(
    () => lectures.find((lecture) => lecture.documentId === lectureId),
    [lectures, lectureId],
  );
  const selectedProgram = programs.find((program) => program.documentId === programId);
  const selectedCourse = programCourses.find((course) => course.documentId === courseId);

  const loadRecords = useCallback(async () => {
    if (!lectureId) return;
    const requestId = recordsRequestId.current + 1;
    recordsRequestId.current = requestId;
    setRecordsLoading(true);
    setError("");
    try {
      const loadedRecords = await loadAllRecords("/api/records", lectureId);
      if (recordsRequestId.current === requestId && activeLectureId.current === lectureId) {
        setRecords(loadedRecords);
      }
    } catch (requestError) {
      if (recordsRequestId.current === requestId) {
        setError(requestError.message || "Attendance records could not be loaded.");
      }
    } finally {
      if (recordsRequestId.current === requestId) setRecordsLoading(false);
    }
  }, [lectureId, loadAllRecords]);

  useEffect(() => {
    recordsRequestId.current += 1;
    if (lectureId) loadRecords();
    else {
      setRecords([]);
      setRecordsLoading(false);
    }
    return () => {
      recordsRequestId.current += 1;
    };
  }, [lectureId, loadRecords]);

  async function printSheet() {
    if (!lectureId) return;
    const requestedLectureId = lectureId;
    const requestId = recordsRequestId.current + 1;
    recordsRequestId.current = requestId;
    setError("");
    try {
      const printRecords = await loadAllRecords("/api/records/print", requestedLectureId);
      if (recordsRequestId.current !== requestId || activeLectureId.current !== requestedLectureId) return;
      setRecords(printRecords);
      window.setTimeout(() => window.print(), 100);
    } catch (requestError) {
      if (recordsRequestId.current === requestId) {
        setError(requestError.message || "The print sheet could not be prepared.");
      }
    }
  }

  const statusCounts = useMemo(
    () =>
      records.reduce(
        (counts, record) => {
          const { className } = statusDetails(record);
          counts[className] += 1;
          return counts;
        },
        { "status-present": 0, "status-with-reason": 0, "status-no-reason": 0 },
      ),
    [records],
  );

  if (!canView) {
    return (
      <SiteShell>
        <div className="notice notice-warning" role="alert">
          Attendance records are available to lecturers and app admins.
        </div>
      </SiteShell>
    );
  }

  return (
    <SiteShell>
      <header className="page-heading heading-with-action">
        <div>
          <p className="eyebrow">LECTURE RECORDS</p>
          <h1>Attendance</h1>
          <p className="muted-copy">Choose a program, course, and lecture to view its attendance roster.</p>
        </div>
        <div className="button-row no-print">
          <button className="button button-secondary" disabled={!lectureId || recordsLoading} onClick={loadRecords} type="button">
            Refresh
          </button>
          <button className="button button-primary" disabled={!lectureId || recordsLoading} onClick={printSheet} type="button">
            Prepare print sheet
          </button>
        </div>
      </header>

      {error && <div className="notice notice-error no-print" role="alert">{error}</div>}
      {loading ? (
        <div className="loading-panel">Loading programs…</div>
      ) : (
        <>
          <section className="panel filter-panel no-print" aria-label="Attendance filters">
            <label className="field">
              <span>Program</span>
              <select
                onChange={(event) => {
                  setProgramId(event.target.value);
                  setCourseId("");
                  setLectureId("");
                  setError("");
                }}
                value={programId}
              >
                <option value="">Select a program</option>
                {programs.map((program) => (
                  <option key={program.documentId} value={program.documentId}>
                    {program.programName || program.programCode || program.documentId}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Course</span>
              <select
                disabled={!programId}
                onChange={(event) => {
                  setCourseId(event.target.value);
                  setLectureId("");
                  setError("");
                }}
                value={courseId}
              >
                <option value="">Select a course</option>
                {programCourses.map((course) => (
                  <option key={course.documentId} value={course.documentId}>
                    {[course.courseCode, course.courseTitle].filter(Boolean).join(" · ") || course.documentId}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Lecture</span>
              <select
                disabled={!courseId}
                onChange={(event) => {
                  setLectureId(event.target.value);
                  setError("");
                }}
                value={lectureId}
              >
                <option value="">Select a lecture</option>
                {lectures.map((lecture) => (
                  <option key={lecture.documentId} value={lecture.documentId}>
                    {`Lecture ${lecture.lectureNumber ?? ""}${lecture.lectureTitle ? ` · ${lecture.lectureTitle}` : ""}${lecture.lectureDate ? ` · ${lecture.lectureDate}` : ""}`}
                  </option>
                ))}
              </select>
            </label>
          </section>

          {selectedLecture && (
            <section className="print-heading" aria-label="Print sheet heading">
              <p className="eyebrow">NILIQ · ATTENDANCE SHEET</p>
              <h2>{selectedCourse?.courseCode} · {selectedCourse?.courseTitle}</h2>
              <p>{selectedProgram?.programName} · Lecture {selectedLecture.lectureNumber} · {selectedLecture.lectureDate}</p>
              <p>{selectedLecture.lectureTitle || selectedLecture.lectureCode || ""}</p>
            </section>
          )}

          {lectureId && (
            <section className="panel roster-panel" aria-live="polite">
              <div className="panel-heading no-print">
                <div>
                  <p className="eyebrow">ATTENDANCE ROSTER</p>
                  <h2>{recordsLoading ? "Loading attendance…" : `${records.length} students`}</h2>
                </div>
                {!recordsLoading && (
                  <div className="status-summary">
                    <span><i className="status-dot dot-present" />{statusCounts["status-present"]} present</span>
                    <span><i className="status-dot dot-warning" />{statusCounts["status-with-reason"]} absent with reason</span>
                    <span><i className="status-dot dot-danger" />{statusCounts["status-no-reason"]} absent without reason</span>
                  </div>
                )}
              </div>
              {records.length === 0 && !recordsLoading ? (
                <div className="empty-panel no-print">
                  <strong>No attendance rows were returned.</strong>
                  <p>Select another lecture or refresh the roster.</p>
                </div>
              ) : (
                <div className="table-scroll">
                  <table className="data-table attendance-table">
                    <thead>
                      <tr>
                        <th scope="col">#</th>
                        <th scope="col">Student</th>
                        <th scope="col">Student ID</th>
                        <th scope="col">Status</th>
                        <th scope="col">Signature</th>
                      </tr>
                    </thead>
                    <tbody>
                      {records.map((record, index) => {
                        const status = statusDetails(record);
                        return (
                          <tr key={record.documentId || `${studentNumber(record)}-${index}`}>
                            <td>{record.position ?? index + 1}</td>
                            <td>{displayName(record)}</td>
                            <td>{studentNumber(record) || "—"}</td>
                            <td><span className={`status-label ${status.className}`}>{status.label}</span></td>
                            <td>
                                {(() => {
                                  if (!record.signatureReference) {
                                    return <span className="signature-empty">Not captured</span>;
                                  }
                                  const reference =
                                    record.signatureReference?.data ?? record.signatureReference;
                                  const signatureId = reference?.id ?? record.signatureReferenceId;
                                  const student = record.student?.data ?? record.student;
                                  const profile =
                                    student?.attributes ? { ...student, ...student.attributes } : student;
                                  const studentDocumentId =
                                    record.studentDocumentId ??
                                    profile?.documentId ??
                                    profile?.studentDocumentId ??
                                    record.student?.documentId;
                                  const key =
                                    record.documentId ||
                                    `${studentDocumentId ?? ""}-${signatureId ?? ""}`;
                                  const signatureUrl = signatureUrls[key];
                                  if (!signatureUrl) {
                                    return <span className="signature-pending">Secure signature unavailable</span>;
                                  }
                                  return (
                                    <img
                                      className="signature-image"
                                      src={signatureUrl}
                                      alt={`Captured signature for ${displayName(record)}`}
                                    />
                                  );
                                })()}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
              <p className="print-only print-footnote">
                Printed from NILIQ. Signature images are shown only through the authorized scoped media endpoint.
              </p>
            </section>
          )}
        </>
      )}
    </SiteShell>
  );
}
