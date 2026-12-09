import axios, { type AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from "axios";
import type {
  ApiError,
  Token,
  UserProfileResponse,
  DocumentResponse,
  DocumentDetailResponse,
  DocumentListResponse,
  ChunkResponse,
  MultipleUploadResponse,
  ResearchQuery,
  ResearchResponse,
  SourceCitation,
  ConversationResponse,
  ConversationDetailResponse,
  MessageResponse,
  ConversationCreate,
  SummaryResponse,
  ComparisonRequest,
  ComparisonResponse,
  ComparisonSection,
  AnalysisRequest,
  AnalysisResponse,
  ScannedNoteResponse,
  ScannedNoteUpdate,
  ReportResponse,
  ReportGenerateRequest,
} from "../types";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api/v1";

class ApiClient {
  private client: AxiosInstance;
  private accessToken: string | null = null;
  private refreshPromise: Promise<string> | null = null;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        "Content-Type": "application/json",
      },
      timeout: 60000,
    });

    this.setupInterceptors();
    this.loadTokenFromStorage();
  }

  private loadTokenFromStorage() {
    const token = localStorage.getItem("access_token");
    if (token) {
      this.accessToken = token;
      this.client.defaults.headers.common.Authorization = `Bearer ${token}`;
    }
  }

  private setupInterceptors() {
    // Request interceptor
    this.client.interceptors.request.use(
      (config: InternalAxiosRequestConfig) => {
        if (this.accessToken && !config.headers.Authorization) {
          config.headers.Authorization = `Bearer ${this.accessToken}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor
    this.client.interceptors.response.use(
      (response) => response,
      async (error: AxiosError<ApiError>) => {
        const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

        // Handle 401 Unauthorized
        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;

          // Clear token and redirect to login
          this.clearAuth();
          window.location.href = "/login";
          return Promise.reject(error);
        }

        // Handle network errors
        if (!error.response) {
          const networkError: ApiError = {
            detail: "Network error. Please check your connection and try again.",
            status: 0,
          };
          return Promise.reject({ ...error, response: { data: networkError } as AxiosError<ApiError>["response"] });
        }

        return Promise.reject(error);
      }
    );
  }

  setAuthToken(token: string) {
    this.accessToken = token;
    this.client.defaults.headers.common.Authorization = `Bearer ${token}`;
    localStorage.setItem("access_token", token);
  }

  clearAuth() {
    this.accessToken = null;
    delete this.client.defaults.headers.common.Authorization;
    localStorage.removeItem("access_token");
    localStorage.removeItem("user");
  }

  getClient(): AxiosInstance {
    return this.client;
  }

  isAuthenticated(): boolean {
    return !!this.accessToken;
  }

  // Auth endpoints
  async register(data: { email: string; password: string; full_name?: string }): Promise<UserProfileResponse> {
    const response = await this.client.post<UserProfileResponse>("/auth/register", data);
    return response.data;
  }

  async login(data: { email: string; password: string }): Promise<Token> {
    const response = await this.client.post<Token>("/auth/login", data);
    return response.data;
  }

  async logout(): Promise<void> {
    await this.client.post("/auth/logout");
    this.clearAuth();
  }

  async getCurrentUser(): Promise<UserProfileResponse> {
    const response = await this.client.get<UserProfileResponse>("/auth/me");
    return response.data;
  }

  async updateProfile(data: { full_name?: string; email?: string }): Promise<UserProfileResponse> {
    const response = await this.client.put<UserProfileResponse>("/auth/me", data);
    return response.data;
  }

  // Document endpoints
  async uploadDocument(file: File, onProgress?: (progress: number) => void): Promise<DocumentResponse> {
    const formData = new FormData();
    formData.append("file", file);

    const response = await this.client.post<DocumentResponse>("/documents/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress: (progressEvent) => {
        if (progressEvent.total && onProgress) {
          onProgress(Math.round((progressEvent.loaded * 100) / progressEvent.total));
        }
      },
    });
    return response.data;
  }

  async uploadMultipleDocuments(files: File[], onProgress?: (fileIndex: number, progress: number) => void): Promise<MultipleUploadResponse> {
    const formData = new FormData();
    files.forEach((file) => formData.append("files", file));

    const response = await this.client.post<MultipleUploadResponse>("/documents/upload/multiple", formData, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress: (progressEvent) => {
        // For multiple files, we can't easily track individual file progress
      },
    });
    return response.data;
  }

  async listDocuments(page = 1, perPage = 20): Promise<DocumentListResponse> {
    const response = await this.client.get<DocumentListResponse>("/documents/", {
      params: { page, per_page: perPage },
    });
    return response.data;
  }

  async getDocument(documentId: number): Promise<DocumentDetailResponse> {
    const response = await this.client.get<DocumentDetailResponse>(`/documents/${documentId}`);
    return response.data;
  }

  async getDocumentChunks(documentId: number): Promise<ChunkResponse[]> {
    const response = await this.client.get<ChunkResponse[]>(`/documents/${documentId}/chunks`);
    return response.data;
  }

  async deleteDocument(documentId: number): Promise<void> {
    await this.client.delete(`/documents/${documentId}`);
  }

  // Research/Chat endpoints
  async askQuestion(data: ResearchQuery): Promise<ResearchResponse> {
    const response = await this.client.post<ResearchResponse>("/research/ask", data);
    return response.data;
  }

  async getConversationHistory(page = 1, perPage = 20): Promise<ConversationResponse[]> {
    const response = await this.client.get<ConversationResponse[]>("/research/history", {
      params: { page, per_page: perPage },
    });
    return response.data;
  }

  async getConversation(conversationId: number): Promise<ConversationDetailResponse> {
    const response = await this.client.get<ConversationDetailResponse>(`/research/history/${conversationId}`);
    return response.data;
  }

  async createConversation(data: ConversationCreate): Promise<ConversationResponse> {
    const response = await this.client.post<ConversationResponse>("/research/conversations", data);
    return response.data;
  }

  async deleteConversation(conversationId: number): Promise<void> {
    await this.client.delete(`/research/conversations/${conversationId}`);
  }

  async analyzeDocuments(data: AnalysisRequest): Promise<AnalysisResponse> {
    const response = await this.client.post<AnalysisResponse>("/research/analyze", data);
    return response.data;
  }

  // Summarization endpoints
  async generateSummary(documentId: number): Promise<SummaryResponse> {
    const response = await this.client.post<SummaryResponse>(`/summaries/${documentId}`);
    return response.data;
  }

  async getSummary(documentId: number): Promise<SummaryResponse> {
    const response = await this.client.get<SummaryResponse>(`/summaries/${documentId}`);
    return response.data;
  }

  async deleteSummary(documentId: number): Promise<void> {
    await this.client.delete(`/summaries/${documentId}`);
  }

  // Comparison endpoints
  async compareDocuments(data: ComparisonRequest): Promise<ComparisonResponse> {
    const response = await this.client.post<ComparisonResponse>("/comparison/", data);
    return response.data;
  }

  // Reports endpoints
  async generateReport(data: ReportGenerateRequest): Promise<ReportResponse> {
    const response = await this.client.post<ReportResponse>("/reports/generate", data);
    return response.data;
  }

  async listReports(page = 1, perPage = 20): Promise<ReportResponse[]> {
    const response = await this.client.get<ReportResponse[]>("/reports/", {
      params: { page, per_page: perPage },
    });
    return response.data;
  }

  async getReport(reportId: number): Promise<ReportResponse> {
    const response = await this.client.get<ReportResponse>(`/reports/${reportId}`);
    return response.data;
  }

  async downloadReport(reportId: number): Promise<Blob> {
    const response = await this.client.get(`/reports/${reportId}/download`, {
      responseType: "blob",
    });
    return response.data;
  }

  async deleteReport(reportId: number): Promise<void> {
    await this.client.delete(`/reports/${reportId}`);
  }

  // Scanned Notes endpoints
  async uploadScannedNote(file: File, onProgress?: (progress: number) => void): Promise<ScannedNoteResponse> {
    const formData = new FormData();
    formData.append("file", file);

    const response = await this.client.post<ScannedNoteResponse>("/scanned-notes/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress: (progressEvent) => {
        if (progressEvent.total && onProgress) {
          onProgress(Math.round((progressEvent.loaded * 100) / progressEvent.total));
        }
      },
    });
    return response.data;
  }

  async listScannedNotes(page = 1, perPage = 20): Promise<ScannedNoteResponse[]> {
    const response = await this.client.get<ScannedNoteResponse[]>("/scanned-notes/", {
      params: { page, per_page: perPage },
    });
    return response.data;
  }

  async getScannedNote(noteId: number): Promise<ScannedNoteResponse> {
    const response = await this.client.get<ScannedNoteResponse>(`/scanned-notes/${noteId}`);
    return response.data;
  }

  async updateScannedNote(noteId: number, data: ScannedNoteUpdate): Promise<ScannedNoteResponse> {
    const response = await this.client.put<ScannedNoteResponse>(`/scanned-notes/${noteId}`, data);
    return response.data;
  }

  async deleteScannedNote(noteId: number): Promise<void> {
    await this.client.delete(`/scanned-notes/${noteId}`);
  }

  // User Profile endpoints
  async getUserProfile(): Promise<UserProfileResponse> {
    const response = await this.client.get<UserProfileResponse>("/users/profile");
    return response.data;
  }

  async updateUserProfile(data: { full_name?: string; email?: string }): Promise<UserProfileResponse> {
    const response = await this.client.put<UserProfileResponse>("/users/profile", data);
    return response.data;
  }

  // Health check
  async healthCheck(): Promise<{ status: string; service: string; version: string }> {
    const response = await this.client.get("/health");
    return response.data;
  }
}

// Export singleton instance
export const apiClient = new ApiClient();