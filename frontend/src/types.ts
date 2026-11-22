export type Role = "requester" | "agent" | "manager" | "admin";

export type RequestStatus =
  | "submitted"
  | "in_review"
  | "in_progress"
  | "answered"
  | "closed"
  | "rejected";

export type Priority = "low" | "medium" | "high" | "urgent";

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  department_id: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Department {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
}

export interface RequestItem {
  id: string;
  ticket: string;
  title: string;
  description: string;
  status: RequestStatus;
  priority: Priority;
  requester_id: string;
  category_id: string;
  department_id: string | null;
  assignee_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Comment {
  id: string;
  body: string;
  created_at: string;
  author_id: string;
}

export interface Attachment {
  id: string;
  filename: string;
  content_type: string | null;
  size: number;
  created_at: string;
  uploader_id: string;
}

export interface Activity {
  id: string;
  action: string;
  detail: string | null;
  created_at: string;
  actor_id: string | null;
}

export interface RequestDetail extends RequestItem {
  category: Category | null;
  department: Department | null;
  comments: Comment[];
  attachments: Attachment[];
  activities: Activity[];
}

export interface CountBucket {
  key: string;
  count: number;
}

export interface Dashboard {
  total: number;
  by_status: CountBucket[];
  by_priority: CountBucket[];
  by_category: CountBucket[];
  by_department: CountBucket[];
  open_total: number;
  recent: RequestItem[];
}

export interface RequestList {
  total: number;
  items: RequestItem[];
}
