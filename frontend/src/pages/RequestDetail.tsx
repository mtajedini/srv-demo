import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { requestsApi } from "../api";
import { useAuth } from "../auth";
import { useFormatDate, useI18n } from "../i18n/i18n";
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

// Backend activity actions -> translation keys.
const ACTION_KEYS: Record<string, string> = {
  created: "detail.act.created",
  updated: "detail.act.updated",
  commented: "detail.act.commented",
  attachment: "detail.act.attachment",
};

export function RequestDetailPage() {
  const { id = "" } = useParams();
  const { user } = useAuth();
  const { t } = useI18n();
  const fmt = useFormatDate();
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
      setError(t("detail.notFound"));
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
  if (!request) return <p className="muted">{t("common.loading")}</p>;

  const canEdit = user?.role === "manager" || user?.role === "admin" || user?.role === "agent";

  return (
    <>
      <p>
        <Link to="/requests">{t("detail.back")}</Link>
      </p>
      <div className="card">
        <div className="row">
          <h2 style={{ margin: 0 }}>{request.title}</h2>
          <span className="muted">{request.ticket}</span>
          <span className={`badge ${request.status}`}>{t(`status.${request.status}`)}</span>
          <span className={`badge ${request.priority}`}>{t(`priority.${request.priority}`)}</span>
        </div>
        <p>{request.description}</p>
        <div className="muted" style={{ fontSize: 13 }}>
          {t("detail.category")}: {request.category?.name ?? "—"} · {t("detail.department")}:{" "}
          {request.department?.name ?? t("detail.unassigned")} · {t("detail.opened")}{" "}
          {fmt(request.created_at)}
        </div>
      </div>

      {canEdit && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>{t("detail.update")}</h3>
          <div className="filters">
            <div>
              <label>{t("detail.status")}</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as RequestStatus)}>
                {STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {t(`status.${value}`)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label>{t("detail.priority")}</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
                {PRIORITIES.map((value) => (
                  <option key={value} value={value}>
                    {t(`priority.${value}`)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label>&nbsp;</label>
              <button onClick={saveChanges}>{t("detail.saveChanges")}</button>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <h3 style={{ marginTop: 0 }}>{t("detail.comments")}</h3>
        {request.comments.length === 0 && <p className="muted">{t("detail.noComments")}</p>}
        {request.comments.map((item) => (
          <div className="comment" key={item.id}>
            <div>{item.body}</div>
            <div className="muted" style={{ fontSize: 12 }}>
              {fmt(item.created_at)}
            </div>
          </div>
        ))}
        <form className="row" onSubmit={postComment}>
          <input
            placeholder={t("detail.writeComment")}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
          <button>{t("detail.send")}</button>
        </form>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>{t("detail.attachments")}</h3>
        {request.attachments.length === 0 && <p className="muted">{t("detail.noAttachments")}</p>}
        <ul>
          {request.attachments.map((item) => (
            <li key={item.id}>
              {item.filename} <span className="muted">({item.size} bytes)</span>
            </li>
          ))}
        </ul>
        <input type="file" onChange={(e) => upload(e.target.files?.[0] ?? null)} />
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>{t("detail.activity")}</h3>
        {request.activities.map((item) => (
          <div className="activity" key={item.id}>
            <strong>{t((ACTION_KEYS[item.action] ?? "detail.act.updated") as never)}</strong>
            {item.detail ? ` — ${item.detail}` : ""} · {fmt(item.created_at)}
          </div>
        ))}
      </div>
    </>
  );
}
