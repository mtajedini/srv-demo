import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { adminApi, requestsApi } from "../api";
import { useI18n } from "../i18n/i18n";
import type { Category, Priority } from "../types";

const PRIORITIES: Priority[] = ["low", "medium", "high", "urgent"];

export function NewRequestPage() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const [categories, setCategories] = useState<Category[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    adminApi
      .categories()
      .then((data) => setCategories(data.filter((item) => item.is_active)))
      .catch(() => setCategories([]));
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const created = await requestsApi.create({
        title,
        description,
        category_id: categoryId,
        priority,
      });
      navigate(`/requests/${created.id}`);
    } catch {
      setError(t("newRequest.failed"));
      setBusy(false);
    }
  };

  return (
    <div className="card" style={{ maxWidth: 640 }}>
      <h2 style={{ marginTop: 0 }}>{t("newRequest.title")}</h2>
      <form className="stack" onSubmit={submit}>
        <div>
          <label>{t("newRequest.fieldTitle")}</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} />
        </div>
        <div>
          <label>{t("newRequest.fieldDescription")}</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />
        </div>
        <div>
          <label>{t("newRequest.fieldCategory")}</label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            required
          >
            <option value="">{t("newRequest.selectCategory")}</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label>{t("newRequest.fieldPriority")}</label>
          <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
            {PRIORITIES.map((value) => (
              <option key={value} value={value}>
                {t(`priority.${value}`)}
              </option>
            ))}
          </select>
        </div>
        {error && <div className="error">{error}</div>}
        <div className="row">
          <button disabled={busy}>
            {busy ? t("newRequest.submitting") : t("newRequest.submit")}
          </button>
          <button type="button" className="secondary" onClick={() => navigate(-1)}>
            {t("common.cancel")}
          </button>
        </div>
      </form>
    </div>
  );
}
