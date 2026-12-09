// API Response Types
export interface ApiResponse<T = unknown> {
  data: T;
  message?: string;
}

export interface ApiError {
  detail: string;
  status?: number;
}

// Authentication Types
export interface UserRegister {
  email: string;
  password: string;
  full_name?: string;
}

export interface UserLogin {
  email: string;
  password: string;
}

export interface Token {
  access_token: string;
  token_type: string;
}

export interface UserResponse {
  id: number;
  email: string;
  full_name: string | null;
  is_active: boolean;
  created_at: string;
}

export interface UserUpdate {
  full_name?: string;
  email?: string;
}

export interface UserProfileResponse extends UserResponse {
  document_count: number;
  conversation_count: number;
  summary_count: number;
  scanned_note_count: number;
  report_count: number;
}

// Document Types
export type DocumentType = "pdf" | "scanned_note";
export type DocumentStatus = "pending" | "processing" | "completed" | "failed";

export interface DocumentResponse {
  id: number;
  filename: string;
  document_type: DocumentType;
  status: DocumentStatus;
  page_count: number;
  file_size: number;
  created_at: string;
}

export interface DocumentDetailResponse extends DocumentResponse {
  doc_metadata?: Record<string, unknown>;
  updated_at?: string;
}

export interface DocumentListResponse {
  documents: DocumentResponse[];
  total: number;
}

export interface ChunkResponse {
  id: number;
  chunk_index: number;
  page_number: number;
  content: string;
}

export interface MultipleUploadItem {
  filename: string;
  success: boolean;
  document_id?: number;
  status?: string;
  error?: string;
}

export interface MultipleUploadResponse {
  total_files: number;
  successful_uploads: number;
  failed_uploads: number;
  results: MultipleUploadItem[];
}

// Research/Chat Types
export interface ResearchQuery {
  question: string;
  document_ids?: number[];
  conversation_id?: number;
}

export interface SourceCitation {
  document_id: number;
  document_name: string;
  page_number: number;
  chunk_index: number;
  excerpt: string;
}

export interface ResearchResponse {
  answer: string;
  sources: SourceCitation[];
  conversation_id: number;
}

export interface ConversationCreate {
  title: string;
}

export interface ConversationResponse {
  id: number;
  title: string;
  created_at: string;
  updated_at?: string;
}

export interface MessageResponse {
  id: number;
  role: "user" | "assistant";
  content: string;
  sources?: SourceCitation[];
  created_at: string;
}

export interface ConversationDetailResponse extends ConversationResponse {
  messages: MessageResponse[];
}

// Summarization Types
export interface SummaryResponse {
  id: number;
  document_id: number;
  content: string;
  created_at: string;
}

// Comparison Types
export interface ComparisonRequest {
  document_ids: number[];
}

export interface ComparisonSection {
  category: string;
  analysis: string;
  papers: Record<string, unknown>;
}

export interface ComparisonResponse {
  document_ids: number[];
  comparison: ComparisonSection[];
  created_at: string;
}

// Analysis Types
export interface AnalysisRequest {
  document_ids: number[];
  focus?: string;
}

export interface AnalysisResponse {
  document_ids: number[];
  themes: string[];
  methodologies: string[];
  findings: string[];
  limitations: string[];
  research_gaps: string[];
  created_at: string;
}

// Scanned Notes Types
export interface ScannedNoteResponse {
  id: number;
  image_path: string;
  extracted_text: string | null;
  status: DocumentStatus;
  created_at: string;
  updated_at?: string;
}

export interface ScannedNoteUpdate {
  extracted_text: string;
}

// Reports Types
export interface ReportResponse {
  id: number;
  title: string;
  file_path: string;
  format: "pdf" | "docx";
  created_at: string;
}

export interface ReportGenerateRequest {
  title: string;
  document_ids: number[];
  format: "pdf" | "docx";
  include_summaries?: boolean;
  include_comparison?: boolean;
  include_analysis?: boolean;
}

// UI State Types
export interface UploadProgress {
  file: File;
  progress: number;
  status: "pending" | "uploading" | "completed" | "error";
  error?: string;
  document_id?: number;
}

export interface Toast {
  id: string;
  type: "success" | "error" | "warning" | "info";
  title: string;
  message?: string;
  duration?: number;
}

export interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  children?: NavItem[];
}

// Theme
export type Theme = "dark" | "light" | "system";