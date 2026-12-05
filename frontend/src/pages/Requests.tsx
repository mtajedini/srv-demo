import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { requestsApi, type RequestQueryParams } from "../api";
import { useAuth } from "../auth";
import { useFormatDate, useI18n } from "../i18n/i18n";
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
  const { t } = useI18n();
  const fmt = useFormatDate();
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
        <h2 style={{ margin: 0 }}>{t("requests.title")}</h2>
        <span className="muted">{t("requests.total", { count: total })}</span>
        <span className="right" />
        {user?.role === "requester" && (
          <Link to="/requests/new">
            <button>{t("nav.newRequest")}</button>
          </Link>
        )}
      </div>

      <div className="card">
        <div className="filters">
          <div>
            <label>{t("requests.status")}</label>
            <select
              value={filters.status ?? ""}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  status: (e.target.value || undefined) as RequestStatus | undefined,
                }))
              }
            >
              <option value="">{t("common.all")}</option>
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {t(`status.${status}`)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label>{t("requests.priority")}</label>
            <select
              value={filters.priority ?? ""}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  priority: (e.target.value || undefined) as Priority | undefined,
                }))
              }
            >
              <option value="">{t("common.all")}</option>
              {PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {t(`priority.${priority}`)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label>{t("requests.search")}</label>
            <input
              placeholder={t("requests.searchPlaceholder")}
              defaultValue={filters.q ?? ""}
              onBlur={(e) => setFilters((prev) => ({ ...prev, q: e.target.value || undefined }))}
            />
          </div>
          {!isManager && (
            <div>
              <label>&nbsp;</label>
              <button className="secondary" onClick={() => setFilters({})}>
                {t("common.clear")}
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        {loading ? (
          <p className="muted">{t("common.loading")}</p>
        ) : items.length === 0 ? (
          <p className="muted">{t("requests.empty")}</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>{t("requests.colTicket")}</th>
                <th>{t("requests.colTitle")}</th>
                <th>{t("requests.colStatus")}</th>
                <th>{t("requests.colPriority")}</th>
                <th>{t("requests.colCreated")}</th>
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
                    <span className={`badge ${item.status}`}>{t(`status.${item.status}`)}</span>
                  </td>
                  <td>
                    <span className={`badge ${item.priority}`}>
                      {t(`priority.${item.priority}`)}
                    </span>
                  </td>
                  <td className="muted">{fmt(item.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
