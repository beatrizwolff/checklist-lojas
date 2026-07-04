export type Role = 'admin' | 'supervisor';
export type ItemStatus = 'ok' | 'not_ok';

export interface Profile {
  id: string;
  name: string;
  email: string;
  role: Role;
  created_at: string;
}

export interface Store {
  id: string;
  name: string;
  address: string | null;
  city: string | null;
  supervisor_id: string | null;
  alert_email: string | null;
  active: boolean;
  created_at: string;
  profiles?: Profile | null;
}

export interface ChecklistSection {
  id: string;
  name: string;
  sort_order: number;
  active: boolean;
  checklist_items?: ChecklistItem[];
}

export interface ChecklistItem {
  id: string;
  section_id: string;
  question: string;
  sort_order: number;
  active: boolean;
}

export interface Visit {
  id: string;
  store_id: string;
  supervisor_id: string;
  visit_date: string;
  notes: string | null;
  created_at: string;
  stores?: Store;
  profiles?: Profile;
}

export interface VisitAnswer {
  id: string;
  visit_id: string;
  checklist_item_id: string;
  status: ItemStatus;
  observation: string | null;
  photo_url: string | null;
  created_at: string;
}

export interface StoreItemStatus {
  store_id: string;
  checklist_item_id: string;
  status: ItemStatus;
  observation: string | null;
  photo_url: string | null;
  last_visit_id: string | null;
  first_flagged_at: string | null;
  updated_at: string;
  stores?: Store;
  checklist_items?: ChecklistItem & { checklist_sections?: ChecklistSection };
}
