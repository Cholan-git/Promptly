export type ProjectStatus = "discovery" | "specification" | "approved" | "completed";
export type AIMode = "live" | "demo";
export type DocumentType = "ba_doc" | "dev_prompt";

export interface AIStatus {
  mode: AIMode;
  ai_configured: boolean;
  model: string;
  message: string;
}

export interface Project {
  id: number;
  name: string;
  description: string;
  problem_statement: string;
  target_audience: string;
  preferred_stack: string;
  status: ProjectStatus;
  created_at: string;
  updated_at: string;
  message_count: number;
  has_specification: boolean;
  spec_approved: boolean;
  document_count: number;
}

export interface ProjectCreateInput {
  name: string;
  description: string;
  problem_statement?: string;
  target_audience?: string;
  preferred_stack?: string;
}

export interface ProjectUpdateInput {
  name?: string;
  description?: string;
  problem_statement?: string;
  target_audience?: string;
  preferred_stack?: string;
  status?: ProjectStatus;
}

export interface DiscoveryMessage {
  id: number;
  project_id: number;
  role: "user" | "assistant";
  content: string;
  topic: string | null;
  is_demo: boolean;
  created_at: string;
}

export interface DiscoveryAreaStatus {
  id: string;
  label: string;
  covered: boolean;
}

export interface DiscoveryProgress {
  covered_count: number;
  total_count: number;
  percent: number;
  is_complete: boolean;
  areas: DiscoveryAreaStatus[];
}

export interface DiscoveryState {
  project_id: number;
  mode: AIMode;
  messages: DiscoveryMessage[];
  progress: DiscoveryProgress;
}

export interface SendMessageResult {
  user_message: DiscoveryMessage;
  assistant_message: DiscoveryMessage;
  progress: DiscoveryProgress;
  mode: AIMode;
  notice?: string | null;
}

export interface SpecItem {
  id: string;
  text: string;
  source: "confirmed" | "assumption";
}

export interface SpecSection {
  key: string;
  title: string;
  items: SpecItem[];
}

export interface ParsedSpecification {
  summary: string;
  sections: SpecSection[];
}

export interface SpecificationRecord {
  id: number;
  project_id: number;
  content: string;
  approved: boolean;
  is_demo: boolean;
  updated_at: string;
  mode: AIMode;
  notice?: string | null;
}

export interface DocumentRecord {
  id: number;
  project_id: number;
  document_type: DocumentType;
  content: string;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
  mode: AIMode;
  notice?: string | null;
}

export interface ProjectDetail extends Project {
  messages: DiscoveryMessage[];
  specification: SpecificationRecord | null;
  documents: DocumentRecord[];
}
