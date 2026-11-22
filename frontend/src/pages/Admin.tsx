import { useEffect, useState } from "react";
import { adminApi } from "../api";
import { useAuth } from "../auth";
import type { Category, Department, Role, User } from "../types";

const ROLES: Role[] = ["requester", "agent", "manager", "admin"];

export function AdminPage() {
  const { user: currentUser } = useAuth();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const [departmentData, categoryData, userData] = await Promise.all([
        adminApi.departments(),
        adminApi.categories(),
        adminApi.users(),
      ]);
      setDepartments(departmentData);
      setCategories(categoryData);
      setUsers(userData);
    } catch {
      setError("Could not load administration data.");
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const addDepartment = async () => {
    const name = window.prompt("Department name");
    if (!name) return;
    const created = await adminApi.createDepartment(name, "");
    setDepartments((prev) => [...prev, created]);
  };

  const addCategory = async () => {
    const name = window.prompt("Category name");
    if (!name) return;
    const created = await adminApi.createCategory(name, "");
    setCategories((prev) => [...prev, created]);
  };

  const toggleCategory = async (category: Category) => {
    const updated = await adminApi.updateCategory(
      category.id,
      category.name,
      category.description ?? "",
      !category.is_active
    );
    setCategories((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
  };

  const changeRole = async (target: User, role: Role) => {
    const updated = await adminApi.updateUser(target.id, { role });
    setUsers((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
  };

  if (error) return <div className="card error">{error}</div>;

  return (
    <>
      <h2>Administration</h2>

      <div className="card">
        <div className="row">
          <h3 style={{ margin: 0 }}>Departments</h3>
          <span className="right" />
          <button onClick={addDepartment}>Add department</button>
        </div>
        <table>
          <tbody>
            {departments.map((department) => (
              <tr key={department.id}>
                <td>{department.name}</td>
                <td className="muted">{department.description || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card">
        <div className="row">
          <h3 style={{ margin: 0 }}>Categories</h3>
          <span className="right" />
          <button onClick={addCategory}>Add category</button>
        </div>
        <table>
          <tbody>
            {categories.map((category) => (
              <tr key={category.id}>
                <td>{category.name}</td>
                <td className="muted">{category.description || "—"}</td>
                <td>
                  <span className={`badge ${category.is_active ? "answered" : "closed"}`}>
                    {category.is_active ? "active" : "inactive"}
                  </span>
                </td>
                <td className="right">
                  <button className="secondary" onClick={() => toggleCategory(category)}>
                    Toggle
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Users</h3>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Department</th>
            </tr>
          </thead>
          <tbody>
            {users.map((target) => (
              <tr key={target.id}>
                <td>{target.full_name}</td>
                <td>{target.email}</td>
                <td>
                  <select
                    value={target.role}
                    disabled={target.id === currentUser?.id}
                    onChange={(event) => changeRole(target, event.target.value as Role)}
                  >
                    {ROLES.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="muted">
                  {departments.find((item) => item.id === target.department_id)?.name ?? "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
