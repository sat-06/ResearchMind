import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Brain, FolderKanban, MessageSquare, FileOutput, Upload, FileText, Clock, CheckCircle, AlertCircle, Trash2, MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { cn } from "@/utils/cn";
import { formatDate, formatRelativeTime, getStatusColor, getStatusLabel } from "@/utils/formatters";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { apiClient } from "@/api/client";
import type { DocumentResponse, ConversationResponse, ReportResponse, UserProfileResponse } from "@/types";

const stats = [
  { label: "Documents", icon: FolderKanban, color: "text-blue-500", bg: "bg-blue-500/10" },
  { label: "Conversations", icon: MessageSquare, color: "text-green-500", bg: "bg-green-500/10" },
  { label: "Reports", icon: FileOutput, color: "text-purple-500", bg: "bg-purple-500/10" },
  { label: "Scanned Notes", icon: Brain, color: "text-orange-500", bg: "bg-orange-500/10" },
];

export function DashboardPage() {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [conversations, setConversations] = useState<ConversationResponse[]>([]);
  const [reports, setReports] = useState<ReportResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboardData = async () => {
    try {
      setIsLoading(true);
      const [docsRes, convRes, reportsRes, profileRes] = await Promise.allSettled([
        apiClient.listDocuments(1, 5),
        apiClient.getConversationHistory(1, 5),
        apiClient.listReports(1, 5),
        apiClient.getUserProfile(),
      ]);

      if (docsRes.status === "fulfilled") setDocuments(docsRes.value.documents);
      if (convRes.status === "fulfilled") setConversations(convRes.value);
      if (reportsRes.status === "fulfilled") setReports(reportsRes.value);
      if (profileRes.status === "fulfilled") refreshUser();

      const errors = [docsRes, convRes, reportsRes, profileRes]
        .filter((r): r is PromiseRejectedResult => r.status === "rejected")
        .map((r) => r.reason);

      if (errors.length > 0) {
        console.error("Dashboard fetch errors:", errors);
        setError("Some data could not be loaded");
      }
    } catch (err) {
      console.error("Dashboard fetch failed:", err);
      setError("Failed to load dashboard data");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleDeleteDocument = async (documentId: number) => {
    if (!window.confirm("Are you sure you want to delete this document? This action cannot be undone.")) return;
    try {
      await apiClient.deleteDocument(documentId);
      setDocuments((prev) => prev.filter((d) => d.id !== documentId));
      toast({ type: "success", title: "Document deleted" });
      refreshUser();
    } catch (err) {
      toast({ type: "error", title: "Failed to delete document" });
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="h-24" />
          ))}
        </div>
        <Card className="h-64" />
        <Card className="h-64" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Welcome back, {user?.full_name?.split(" ")[0] || "Researcher"}</h1>
          <p className="text-muted-foreground mt-1">Here's what's happening with your research today.</p>
        </div>
        <Button asChild className="gap-2">
          <Link to="/documents">
            <Upload className="h-4 w-4" />
            Upload Document
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat, index) => (
          <Card key={stat.label} className="transition-all hover:shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
                  <p className="text-3xl font-bold mt-1">
                    {index === 0 ? user?.document_count : index === 1 ? user?.conversation_count : index === 2 ? user?.report_count : user?.scanned_note_count || 0}
                  </p>
                </div>
                <div className={cn("p-3 rounded-xl", stat.bg)}>
                  <stat.icon className={cn("h-6 w-6", stat.color)} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Documents</CardTitle>
              <CardDescription>Your most recently uploaded papers</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/documents">View all</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {documents.length === 0 ? (
              <div className="text-center py-12">
                <FolderKanban className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
                <h3 className="font-medium mb-2">No documents yet</h3>
                <p className="text-muted-foreground mb-4">Upload your first research paper to get started</p>
                <Button asChild className="gap-2">
                  <Link to="/documents">
                    <Upload className="h-4 w-4" />
                    Upload Document
                  </Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between p-4 rounded-lg border border-border bg-card hover:bg-accent/30 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className={cn("p-2 rounded-lg", getStatusColor(doc.status))}>
                        <FileText className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-medium truncate max-w-xs">{doc.filename}</p>
                        <p className="text-sm text-muted-foreground">
                          {doc.page_count} pages • {formatRelativeTime(doc.created_at)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={doc.status === "completed" ? "success" : doc.status === "processing" ? "primary" : "destructive"}>
                        {getStatusLabel(doc.status)}
                      </Badge>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem asChild>
                                <Link to={`/documents/${doc.id}`}>View details</Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem asChild>
                                <Link to={`/workspace?doc=${doc.id}`}>Open in workspace</Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem asChild>
                                <Link to={`/summaries/${doc.id}`}>Generate summary</Link>
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => handleDeleteDocument(doc.id)} className="text-destructive focus:text-destructive">
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TooltipTrigger>
                        <TooltipContent>More options</TooltipContent>
                      </Tooltip>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>Common tasks to get started</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button variant="outline" className="w-full justify-start gap-3" asChild>
              <Link to="/workspace">
                <MessageSquare className="h-5 w-5" />
                <span>New Research Chat</span>
              </Link>
            </Button>
            <Button variant="outline" className="w-full justify-start gap-3" asChild>
              <Link to="/documents">
                <Upload className="h-5 w-5" />
                <span>Upload Documents</span>
              </Link>
            </Button>
            <Button variant="outline" className="w-full justify-start gap-3" asChild>
              <Link to="/compare">
                <FileText className="h-5 w-5" />
                <span>Compare Papers</span>
              </Link>
            </Button>
            <Button variant="outline" className="w-full justify-start gap-3" asChild>
              <Link to="/reports">
                <FileOutput className="h-5 w-5" />
                <span>Generate Report</span>
              </Link>
            </Button>
            <Button variant="outline" className="w-full justify-start gap-3" asChild>
              <Link to="/notes">
                <Brain className="h-5 w-5" />
                <span>Scan Notes</span>
              </Link>
            </Button>
            <Button variant="outline" className="w-full justify-start gap-3" asChild>
              <Link to="/analysis">
                <Brain className="h-5 w-5" />
                <span>Analyze Research</span>
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Your latest conversations and reports</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/chat">View all</Link>
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {conversations.length === 0 && reports.length === 0 ? (
                <div className="text-center py-8">
                  <Clock className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
                  <h3 className="font-medium mb-2">No recent activity</h3>
                  <p className="text-muted-foreground">Start a research chat or generate a report to see activity here</p>
                </div>
              ) : (
                <>
                  {conversations.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground mb-3">Conversations</h4>
                      <div className="space-y-2">
                        {conversations.slice(0, 3).map((conv) => (
                          <Link
                            key={conv.id}
                            to={`/chat/${conv.id}`}
                            className="flex items-center gap-3 p-3 rounded-lg border border-border hover:bg-accent/30 transition-colors"
                          >
                            <div className="p-2 rounded-lg bg-primary/10 text-primary">
                              <MessageSquare className="h-4 w-4" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium truncate">{conv.title}</p>
                              <p className="text-sm text-muted-foreground">{formatRelativeTime(conv.updated_at || conv.created_at)}</p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                  {reports.length > 0 && (
                    <div className="mt-4">
                      <h4 className="text-sm font-medium text-muted-foreground mb-3">Reports</h4>
                      <div className="space-y-2">
                        {reports.slice(0, 3).map((report) => (
                          <Link
                            key={report.id}
                            to={`/reports/${report.id}`}
                            className="flex items-center gap-3 p-3 rounded-lg border border-border hover:bg-accent/30 transition-colors"
                          >
                            <div className="p-2 rounded-lg bg-purple-500/10 text-purple-500">
                              <FileOutput className="h-4 w-4" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium truncate">{report.title}</p>
                              <p className="text-sm text-muted-foreground">{formatRelativeTime(report.created_at)} • {report.format.toUpperCase()}</p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

