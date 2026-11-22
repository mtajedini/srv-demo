import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { requestsApi } from "../api";
import { useAuth } from "../auth";
import type { Priority, RequestDetail, RequestStatus } from "../types";

const STATUSES: RequestStatus[] = [
  "submitted",
  "in_review",
  "in_progress",
  "answered",
  "closed",
  "rejected",
];

const PRIORITIES: Priority[] = ["low", "medium", "high", "urgent"];

export function RequestDetailPage() {
  const { id = "" } = useParams();
  const { user } = useAuth();
  const [request, setRequest] = useState<RequestDetail | null>(null);
  const [comment, setComment] = useState("");
  const [status, setStatus] = useState<RequestStatus | "">("");
  const [priority, setPriority] = useState<Priority | "">("");
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const data = await requestsApi.get(id);
      setRequest(data);
      setStatus(data.status);
      setPriority(data.priority);
    } catch {
      setError("Request not found or not accessible.");
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const postComment = async (event: FormEvent) => {
    event.preventDefault();
    if (!comment.trim()) return;
    await requestsApi.comment(id, comment.trim());
    setComment("");
    await load();
  };

  const saveChanges = async () => {
    const payload: { status?: RequestStatus; priority?: Priority } = {};
    if (status && status !== request?.status) payload.status = status;
    if (priority && priority !== request?.priority) payload.priority = priority;
    if (Object.keys(payload).length === 0) return;
    await requestsApi.update(id, payload);
    await load();
  };

  const upload = async (file: File | null) => {
    if (!file) return;
    await requestsApi.upload(id, file);
    await load();
  };

  if (error) return <div className="card error">{error}</div>;
  if (!request) return <p className="muted">Loading…</p>;

  const canEdit = user?.role === "manager" || user?.role === "admin" || user?.role === "agent";

  return (
    <>
      <p>
        <Link to="/requests">← Back to requests</Link>
      </p>
      <div className="card">
        <div className="row">
          <h2 style={{ margin: 0 }}>{request.title}</h2>
          <span className="muted">{request.ticket}</span>
          <span className={`badge ${request.status}`}>{request.status.replace("_", " ")}</span>
          <span className={`badge ${request.priority}`}>{request.priority}</span>
        </div>
        <p>{request.description}</p>
        <div className="muted" style={{ fontSize: 13 }}>
          Category: {request.category?.name ?? "—"} · Department:{" "}
          {request.department?.name ?? "unassigned"} · Opened{" "}
          {new Date(request.created_at).toLocaleString()}
        </div>
      </div>

      {canEdit && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Update</h3>
          <div className="filters">
            <div>
              <label>Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as RequestStatus)}>
                {STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {value.replace("_", " ")}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label>Priority</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
                {PRIORITIES.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label>&nbsp;</label>
              <button onClick={saveChanges}>Save changes</button>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Comments</h3>
        {request.comments.length === 0 && <p className="muted">No comments yet.</p>}
        {request.comments.map((item) => (
          <div className="comment" key={item.id}>
            <div>{item.body}</div>
            <div className="muted" style={{ fontSize: 12 }}>
              {new Date(item.created_at).toLocaleString()}
            </div>
          </div>
        ))}
        <form className="row" onSubmit={postComment}>
          <input
            placeholder="Write a comment…"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
          <button>Send</button>
        </form>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Attachments</h3>
        {request.attachments.length === 0 && <p className="muted">No attachments.</p>}
        <ul>
          {request.attachments.map((item) => (
            <li key={item.id}>
              {item.filename} <span className="muted">({item.size} bytes)</span>
            </li>
          ))}
        </ul>
        <input
          type="file"
          onChange={(e) => upload(e.target.files?.[0] ?? null)}
        />
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Activity</h3>
        {request.activities.map((item) => (
          <div className="activity" key={item.id}>
            <strong>{item.action}</strong>
            {item.detail ? ` — ${item.detail}` : ""} ·{" "}
            {new Date(item.created_at).toLocaleString()}
          </div>
        ))}
      </div>
    </>
  );
}
