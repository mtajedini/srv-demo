import { useEffect, useState } from "react";
import { insightsApi } from "../api";
import type { Dashboard } from "../types";

function Bucket({ title, items }: { title: string; items: { key: string; count: number }[] }) {
  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>{title}</h3>
      {items.length === 0 ? (
        <p className="muted">No data.</p>
      ) : (
        <table style={{ maxWidth: 320 }}>
          <tbody>
            {items.map((item) => (
              <tr key={item.key}>
                <td>{item.key}</td>
                <td className="right">{item.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export function DashboardPage() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    insightsApi.dashboard().then(setData).catch(() => setError("Could not load the dashboard."));
  }, []);

  if (error) return <div className="card error">{error}</div>;
  if (!data) return <p className="muted">Loading…</p>;

  return (
    <>
      <div className="row" style={{ marginBottom: 14 }}>
        <h2 style={{ margin: 0 }}>Dashboard</h2>
        <span className="right" />
        <a href={insightsApi.reportCsvUrl()} download>
          <button className="secondary">Export CSV</button>
        </a>
      </div>

      <div className="grid cols-4" style={{ marginBottom: 14 }}>
        <div className="stat">
          <div className="metric">{data.total}</div>
          <div className="muted">Total requests</div>
        </div>
        <div className="stat">
          <div className="metric">{data.open_total}</div>
          <div className="muted">Open</div>
        </div>
        <div className="stat">
          <div className="metric">
            {data.by_priority.find((item) => item.key === "urgent")?.count ?? 0}
          </div>
          <div className="muted">Urgent</div>
        </div>
        <div className="stat">
          <div className="metric">
            {data.by_status.find((item) => item.key === "in_progress")?.count ?? 0}
          </div>
          <div className="muted">In progress</div>
        </div>
      </div>

      <div className="grid cols-2" style={{ marginBottom: 14 }}>
        <Bucket title="By status" items={data.by_status} />
        <Bucket title="By priority" items={data.by_priority} />
        <Bucket title="By category" items={data.by_category} />
        <Bucket title="By department" items={data.by_department} />
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Recent requests</h3>
        <table>
          <thead>
            <tr>
              <th>Ticket</th>
              <th>Title</th>
              <th>Status</th>
              <th>Priority</th>
            </tr>
          </thead>
          <tbody>
            {data.recent.map((item) => (
              <tr key={item.id}>
                <td>{item.ticket}</td>
                <td>{item.title}</td>
                <td>
                  <span className={`badge ${item.status}`}>
                    {item.status.replace("_", " ")}
                  </span>
                </td>
                <td>
                  <span className={`badge ${item.priority}`}>{item.priority}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
