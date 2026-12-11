export function StudentQueueRequirements({ requirements }) {
  if (!Array.isArray(requirements) || requirements.length === 0) return null;
  return (
    <div className="requirements-block">
      <strong>Requirements</strong>
      <ul>{requirements.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul>
    </div>
  );
}

export default function StudentQueueCard({ title, date, requirements, children }) {
  return (
    <article className="student-queue-card">
      <p className="eyebrow">{date || "OPEN QUEUE"}</p>
      <h2>{title || "Your queue title"}</h2>
      <StudentQueueRequirements requirements={requirements} />
      {children}
    </article>
  );
}
