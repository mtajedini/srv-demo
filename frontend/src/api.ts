import axios from "axios";
import type {
  Category,
  Dashboard,
  Department,
  RequestDetail,
  RequestItem,
  RequestList,
  RequestStatus,
  Priority,
  User,
} from "./types";

export const api = axios.create({ baseURL: "/api" });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      localStorage.removeItem("token");
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export interface RegisterPayload {
  email: string;
  full_name: string;
  password: string;
  role?: User["role"];
  department_id?: string | null;
}

export const authApi = {
  register: (payload: RegisterPayload) => api.post<User>("/auth/register", payload).then((r) => r.data),
  login: (email: string, password: string) =>
    api.post<{ access_token: string; token_type: string }>("/auth/login", { email, password }).then((r) => r.data),
  me: () => api.get<User>("/auth/me").then((r) => r.data),
};

export interface RequestQueryParams {
  status?: RequestStatus;
  priority?: Priority;
  category_id?: string;
  department_id?: string;
  q?: string;
  mine?: boolean;
}

export const requestsApi = {
  list: (params: RequestQueryParams = {}) =>
    api.get<RequestList>("/requests", { params }).then((r) => r.data),
  get: (id: string) => api.get<RequestDetail>(`/requests/${id}`).then((r) => r.data),
  create: (payload: { title: string; description: string; category_id: string; priority: Priority }) =>
    api.post<RequestItem>("/requests", payload).then((r) => r.data),
  update: (
    id: string,
    payload: Partial<{
      title: string;
      description: string;
      priority: Priority;
      status: RequestStatus;
      category_id: string;
      department_id: string;
      assignee_id: string;
    }>
  ) => api.patch<RequestItem>(`/requests/${id}`, payload).then((r) => r.data),
  comment: (id: string, body: string) =>
    api.post(`/requests/${id}/comments`, { body }).then((r) => r.data),
  upload: (id: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return api.post(`/requests/${id}/attachments`, form).then((r) => r.data);
  },
};

export const adminApi = {
  departments: () => api.get<Department[]>("/admin/departments").then((r) => r.data),
  createDepartment: (name: string, description: string) =>
    api.post<Department>("/admin/departments", { name, description }).then((r) => r.data),
  updateDepartment: (id: string, name: string, description: string) =>
    api.patch<Department>(`/admin/departments/${id}`, { name, description }).then((r) => r.data),
  categories: () => api.get<Category[]>("/admin/categories").then((r) => r.data),
  createCategory: (name: string, description: string) =>
    api.post<Category>("/admin/categories", { name, description }).then((r) => r.data),
  updateCategory: (id: string, name: string, description: string, is_active: boolean) =>
    api.patch<Category>(`/admin/categories/${id}`, { name, description, is_active }).then((r) => r.data),
  users: () => api.get<User[]>("/admin/users").then((r) => r.data),
  updateUser: (id: string, payload: { role?: User["role"]; department_id?: string | null; is_active?: boolean }) =>
    api.patch<User>(`/admin/users/${id}`, payload).then((r) => r.data),
};

export const insightsApi = {
  dashboard: () => api.get<Dashboard>("/insights/dashboard").then((r) => r.data),
  report: (params: RequestQueryParams = {}) =>
    api.get<RequestItem[]>("/insights/report", { params }).then((r) => r.data),
  reportCsvUrl: () => "/api/insights/report.csv",
};
