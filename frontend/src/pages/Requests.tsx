import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { requestsApi, type RequestQueryParams } from "../api";
import { useAuth } from "../auth";
import type { Priority, RequestItem, RequestStatus } from "../types";

const STATUSES: RequestStatus[] = [
  "submitted",
  "in_review",
  "in_progress",
  "answered",
  "closed",
  "rejected",
];

const PRIORITIES: Priority[] = ["low", "medium", "high", "urgent"];

export function RequestsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<RequestItem[]>([]);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState<RequestQueryParams>({});
  const [loading, setLoading] = useState(true);

  const load = async (params: RequestQueryParams) => {
    setLoading(true);
    try {
      const data = await requestsApi.list(params);
      setItems(data.items);
      setTotal(data.total);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load(filters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  const isManager = user?.role === "manager" || user?.role === "admin";

  return (
    <>
      <div className="row" style={{ marginBottom: 14 }}>
        <h2 style={{ margin: 0 }}>Requests</h2>
        <span className="muted">{total} total</span>
        <span className="right" />
        {user?.role === "requester" && (
          <Link to="/requests/new">
            <button>New request</button>
          </Link>
        )}
      </div>

      <div className="card">
        <div className="filters">
          <div>
            <label>Status</label>
            <select
              value={filters.status ?? ""}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  status: (e.target.value || undefined) as RequestStatus | undefined,
                }))
              }
            >
              <option value="">All</option>
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status.replace("_", " ")}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label>Priority</label>
            <select
              value={filters.priority ?? ""}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  priority: (e.target.value || undefined) as Priority | undefined,
                }))
              }
            >
              <option value="">All</option>
              {PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {priority}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label>Search</label>
            <input
              placeholder="title or description"
              defaultValue={filters.q ?? ""}
              onBlur={(e) => setFilters((prev) => ({ ...prev, q: e.target.value || undefined }))}
            />
          </div>
          {!isManager && (
            <div>
              <label>&nbsp;</label>
              <button className="secondary" onClick={() => setFilters({})}>
                Clear
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        {loading ? (
          <p className="muted">Loading…</p>
        ) : items.length === 0 ? (
          <p className="muted">No requests found.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Ticket</th>
                <th>Title</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>
                    <Link to={`/requests/${item.id}`}>{item.ticket}</Link>
                  </td>
                  <td>{item.title}</td>
                  <td>
                    <span className={`badge ${item.status}`}>{item.status.replace("_", " ")}</span>
                  </td>
                  <td>
                    <span className={`badge ${item.priority}`}>{item.priority}</span>
                  </td>
                  <td className="muted">{new Date(item.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
