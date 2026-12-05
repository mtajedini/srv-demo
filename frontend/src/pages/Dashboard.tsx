import { useEffect, useState } from "react";
import { insightsApi } from "../api";
import { useFormatDate, useI18n } from "../i18n/i18n";
import type { Dashboard } from "../types";

type BucketKey = "status" | "priority" | "raw";

function Bucket({
  title,
  items,
  keyMode,
}: {
  title: string;
  items: { key: string; count: number }[];
  keyMode: BucketKey;
}) {
  const { t } = useI18n();
  const label = (key: string) => {
    if (keyMode === "raw") return key;
    return t(`${keyMode}.${key}` as never) || key;
  };
  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>{title}</h3>
      {items.length === 0 ? (
        <p className="muted">{t("common.noData")}</p>
      ) : (
        <table style={{ maxWidth: 320 }}>
          <tbody>
            {items.map((item) => (
              <tr key={item.key}>
                <td>{label(item.key)}</td>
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
  const { t } = useI18n();
  const fmt = useFormatDate();
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    insightsApi
      .dashboard()
      .then(setData)
      .catch(() => setError(t("dashboard.loadFailed")));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (error) return <div className="card error">{error}</div>;
  if (!data) return <p className="muted">{t("common.loading")}</p>;

  return (
    <>
      <div className="row" style={{ marginBottom: 14 }}>
        <h2 style={{ margin: 0 }}>{t("dashboard.title")}</h2>
        <span className="right" />
        <a href={insightsApi.reportCsvUrl()} download>
          <button className="secondary">{t("dashboard.exportCsv")}</button>
        </a>
      </div>

      <div className="grid cols-4" style={{ marginBottom: 14 }}>
        <div className="stat">
          <div className="metric">{data.total}</div>
          <div className="muted">{t("dashboard.totalRequests")}</div>
        </div>
        <div className="stat">
          <div className="metric">{data.open_total}</div>
          <div className="muted">{t("dashboard.open")}</div>
        </div>
        <div className="stat">
          <div className="metric">
            {data.by_priority.find((item) => item.key === "urgent")?.count ?? 0}
          </div>
          <div className="muted">{t("dashboard.urgent")}</div>
        </div>
        <div className="stat">
          <div className="metric">
            {data.by_status.find((item) => item.key === "in_progress")?.count ?? 0}
          </div>
          <div className="muted">{t("dashboard.inProgress")}</div>
        </div>
      </div>

      <div className="grid cols-2" style={{ marginBottom: 14 }}>
        <Bucket title={t("dashboard.byStatus")} items={data.by_status} keyMode="status" />
        <Bucket title={t("dashboard.byPriority")} items={data.by_priority} keyMode="priority" />
        <Bucket title={t("dashboard.byCategory")} items={data.by_category} keyMode="raw" />
        <Bucket title={t("dashboard.byDepartment")} items={data.by_department} keyMode="raw" />
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>{t("dashboard.recent")}</h3>
        <table>
          <thead>
            <tr>
              <th>{t("requests.colTicket")}</th>
              <th>{t("requests.colTitle")}</th>
              <th>{t("requests.colStatus")}</th>
              <th>{t("requests.colPriority")}</th>
            </tr>
          </thead>
          <tbody>
            {data.recent.map((item) => (
              <tr key={item.id}>
                <td>{item.ticket}</td>
                <td>{item.title}</td>
                <td>
                  <span className={`badge ${item.status}`}>{t(`status.${item.status}`)}</span>
                </td>
                <td>
                  <span className={`badge ${item.priority}`}>
                    {t(`priority.${item.priority}`)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
