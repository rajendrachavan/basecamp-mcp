// OAuth tokens stored on disk
export interface OAuthTokens {
  access_token: string;
  refresh_token: string;
  expires_at: number; // unix timestamp ms
}

// Basecamp account from authorization.json
export interface BasecampAccount {
  id: number;
  name: string;
  product: string;
  href: string;
  app_href: string;
}

export interface AuthorizationInfo {
  expires_at: string;
  identity: {
    id: number;
    first_name: string;
    last_name: string;
    email_address: string;
  };
  accounts: BasecampAccount[];
}

// API response types
export interface Person {
  id: number;
  name: string;
  email_address: string;
  title?: string;
  avatar_url?: string;
}

export interface Bucket {
  id: number;
  name: string;
  type: string;
}

export interface Project {
  id: number;
  status: string;
  name: string;
  description: string;
  purpose: string;
  created_at: string;
  updated_at: string;
  url: string;
  app_url: string;
  dock: DockItem[];
}

export interface DockItem {
  id: number;
  title: string;
  name: string;
  enabled: boolean;
  position: number;
  url: string;
}

export interface Assignment {
  id: number;
  app_url: string;
  content: string;
  starts_on: string | null;
  due_on: string | null;
  bucket: Bucket;
  completed: boolean;
  type: string;
  assignees: Person[];
  comments_count: number;
  has_description: boolean;
  parent?: { id: number; title: string; type: string; url: string };
}

export interface AssignmentsResponse {
  priorities: Assignment[];
  non_priorities: Assignment[];
}

export interface Notification {
  id: number;
  created_at: string;
  updated_at: string;
  section: string;
  unread_count: number;
  unread_at: string | null;
  read_at: string | null;
  readable_sgid: string;
  readable_identifier: string;
  title: string;
  type: string;
  bucket_name: string;
  creator: Person;
  content_excerpt: string;
  app_url: string;
}

export interface NotificationsResponse {
  unreads: Notification[];
  reads: Notification[];
  memories: Notification[];
}

export interface CardTable {
  id: number;
  status: string;
  title: string;
  type: string;
  url: string;
  app_url: string;
  bucket: Bucket;
  lists: CardColumn[];
}

export interface CardColumn {
  id: number;
  title: string;
  type: string;
  cards_count: number;
  cards_url: string;
}

export interface Card {
  id: number;
  status: string;
  title: string;
  content: string;
  due_on: string | null;
  assignees: Person[];
  position: number;
  parent: { id: number; title: string; type: string };
  creator: Person;
  completed: boolean;
  comment_count: number;
  app_url: string;
  url: string;
}

export interface Comment {
  id: number;
  status: string;
  created_at: string;
  updated_at: string;
  content: string;
  creator: Person;
  parent: { id: number; title: string; type: string };
  bucket: Bucket;
  app_url: string;
}

export interface TodoList {
  id: number;
  status: string;
  title: string;
  name: string;
  description: string;
  completed: boolean;
  completed_ratio: string;
  url: string;
  app_url: string;
  todos_url: string;
  bucket: Bucket;
}

export interface Todo {
  id: number;
  status: string;
  content: string;
  description: string;
  starts_on: string | null;
  due_on: string | null;
  completed: boolean;
  assignees: Person[];
  comments_count: number;
  creator: Person;
  bucket: Bucket;
  app_url: string;
  url: string;
}
