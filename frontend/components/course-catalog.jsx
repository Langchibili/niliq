"use client";

import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../lib/api-client.mjs";
import { accountRoles, unwrapData } from "../lib/session.mjs";
import SiteShell from "./site-shell";
import { useSession } from "./session-provider";

function courseRows(payload) {
  const rows = unwrapData(payload);
  return Array.isArray(rows)
    ? rows.map((row) => ({ ...row, ...(row?.attributes ?? {}) }))
    : [];
}

export default function CourseCatalog() {
  const { session } = useSession();
  const token = session?.token;
  const canEdit = accountRoles(session?.user).includes("appAdmin");
  const [courses, setCourses] = useState([]);
  const [editing, setEditing] = useState("");
  const [draft, setDraft] = useState({ courseCode: "", courseTitle: "", courseYear: "" });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadCourses = useCallback(async () => {
    const response = await apiRequest("/api/courses", {
      token,
      query: {
        "pagination[page]": 1,
        "pagination[pageSize]": 100,
        "populate[courseProgram]": true,
      },
    });
    setCourses(courseRows(response));
  }, [token]);

  useEffect(() => {
    let active = true;
    loadCourses()
      .catch((requestError) => {
        if (active) setError(requestError.message || "Courses could not be loaded.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadCourses]);

  function startEdit(course) {
    setEditing(course.documentId);
    setDraft({
      courseCode: course.courseCode || "",
      courseTitle: course.courseTitle || "",
      courseYear: String(course.courseYear ?? ""),
    });
    setError("");
    setNotice("");
  }

  async function saveCourse(event) {
    event.preventDefault();
    const courseYear = Number(draft.courseYear);
    if (!draft.courseCode.trim() || !draft.courseTitle.trim() || !Number.isInteger(courseYear) || courseYear < 1) {
      setError("Enter a course code, title, and year of 1 or higher.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await apiRequest(`/api/courses/${encodeURIComponent(editing)}`, {
        method: "PUT",
        token,
        json: {
          data: {
            courseCode: draft.courseCode.trim(),
            courseTitle: draft.courseTitle.trim(),
            courseYear,
          },
        },
      });
      await loadCourses();
      setEditing("");
      setNotice("Course details saved.");
    } catch (requestError) {
      setError(requestError.message || "Course details could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <SiteShell>
      <header className="page-heading heading-with-action">
        <div>
          <p className="eyebrow">ACADEMIC SETUP</p>
          <h1>Courses</h1>
          <p className="muted-copy">Course codes, program assignments, and enrollment totals when supplied by the API.</p>
        </div>
        <button className="button button-secondary" disabled={loading || busy} onClick={loadCourses} type="button">
          Refresh courses
        </button>
      </header>
      {error && <div className="notice notice-error" role="alert">{error}</div>}
      {notice && <div className="notice notice-success" role="status">{notice}</div>}
      {loading ? (
        <div className="loading-panel">Loading courses…</div>
      ) : courses.length === 0 ? (
        <div className="empty-panel panel">
          <strong>No courses are available.</strong>
          <p>Courses assigned to your account will appear here.</p>
        </div>
      ) : (
        <section className="panel">
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Course code</th>
                  <th scope="col">Course</th>
                  <th scope="col">Program</th>
                  <th scope="col">Year</th>
                  <th scope="col">Students</th>
                  {canEdit && <th scope="col"><span className="sr-only">Actions</span></th>}
                </tr>
              </thead>
              <tbody>
                {courses.map((course) => {
                  const rawProgram = course.courseProgram?.data ?? course.courseProgram;
                  const program = rawProgram?.attributes
                    ? { ...rawProgram, ...rawProgram.attributes }
                    : rawProgram;
                  return (
                    <tr key={course.documentId}>
                      {editing === course.documentId ? (
                        <td colSpan={canEdit ? 6 : 5}>
                          <form className="course-edit-form" onSubmit={saveCourse}>
                            <label className="field">
                              <span>Course code</span>
                              <input maxLength={60} required value={draft.courseCode} onChange={(event) => setDraft((current) => ({ ...current, courseCode: event.target.value }))} />
                            </label>
                            <label className="field">
                              <span>Course title</span>
                              <input maxLength={160} required value={draft.courseTitle} onChange={(event) => setDraft((current) => ({ ...current, courseTitle: event.target.value }))} />
                            </label>
                            <label className="field">
                              <span>Year</span>
                              <input min={1} required type="number" value={draft.courseYear} onChange={(event) => setDraft((current) => ({ ...current, courseYear: event.target.value }))} />
                            </label>
                            <div className="button-row">
                              <button className="button button-primary" disabled={busy} type="submit">{busy ? "Saving…" : "Save"}</button>
                              <button className="button button-secondary" disabled={busy} onClick={() => setEditing("")} type="button">Cancel</button>
                            </div>
                          </form>
                        </td>
                      ) : (
                        <>
                          <td><strong className="course-code">{course.courseCode || "—"}</strong></td>
                          <td>{course.courseTitle || "Untitled course"}</td>
                          <td>{program?.programName || program?.programCode || "—"}</td>
                          <td>{course.courseYear ?? "—"}</td>
                          <td>{course.studentCount ?? course.courseStudentCount ?? "—"}</td>
                          {canEdit && (
                            <td>
                              <button className="text-button" onClick={() => startEdit(course)} type="button">
                                Edit
                              </button>
                            </td>
                          )}
                        </>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {!canEdit && <p className="muted-copy read-only-note">Read-only view. Only an app admin can edit course details.</p>}
        </section>
      )}
    </SiteShell>
  );
}
