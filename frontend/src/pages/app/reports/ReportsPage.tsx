import React, { useState, useEffect } from "react";
import { FileOutput, FileText, CheckCircle, Loader2, AlertCircle, Trash2, MoreHorizontal, Download, Plus, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/utils/cn";
import { formatRelativeTime, formatDate } from "@/utils/formatters";
import { useToast } from "@/context/ToastContext";
import { apiClient } from "@/api/client";
import { useAuth } from "@/context/AuthContext";
import type { DocumentResponse, ReportResponse, ReportGenerateRequest } from "@/types";

export function ReportsPage() {
  const { toast } = useToast();

  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [reports, setReports] = useState<ReportResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedDocIds, setSelectedDocIds] = useState<number[]>([]);
  const [reportTitle, setReportTitle] = useState("");
  const [reportFormat, setReportFormat] = useState<"pdf" | "docx">("pdf");
  const [includeSummaries, setIncludeSummaries] = useState(true);
  const [includeComparison, setIncludeComparison] = useState(false);
  const [includeAnalysis, setIncludeAnalysis] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showGenerateDialog, setShowGenerateDialog] = useState(false);

  const fetchDocuments = async () => {
    try {
      const response = await apiClient.listDocuments(1, 100);
      setDocuments(response.documents.filter((d) => d.status === "completed"));
    } catch (err) {
      console.error("Failed to fetch documents:", err);
    }
  };

  const fetchReports = async () => {
    try {
      const response = await apiClient.listReports(1, 50);
      setReports(response);
    } catch (err) {
      console.error("Failed to fetch reports:", err);
    }
  };

  const handleGenerate = async () => {
    if (selectedDocIds.length === 0) {
      toast({ type: "warning", title: "Select documents", message: "Please select at least one document." });
      return;
    }
    if (!reportTitle.trim()) {
      toast({ type: "warning", title: "Enter title", message: "Please enter a report title." });
      return;
    }

    setIsGenerating(true);
    try {
      const request: ReportGenerateRequest = {
        title: reportTitle.trim(),
        document_ids: selectedDocIds,
        format: reportFormat,
        include_summaries: includeSummaries,
        include_comparison: includeComparison,
        include_analysis: includeAnalysis,
      };
      const report = await apiClient.generateReport(request);
      setReports((prev) => [report, ...prev]);
      toast({ type: "success", title: "Report generated", message: `${report.format.toUpperCase()} report ready for download` });
      setShowGenerateDialog(false);
      setReportTitle("");
      setSelectedDocIds([]);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Report generation failed";
      toast({ type: "error", title: "Generation failed", message });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = async (report: ReportResponse) => {
    try {
      const blob = await apiClient.downloadReport(report.id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${report.title}.${report.format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      toast({ type: "error", title: "Download failed" });
    }
  };

  const handleDeleteReport = async (reportId: number) => {
    if (!window.confirm("Are you sure you want to delete this report?")) return;
    try {
      await apiClient.deleteReport(reportId);
      setReports((prev) => prev.filter((r) => r.id !== reportId));
      toast({ type: "success", title: "Report deleted" });
    } catch (err) {
      toast({ type: "error", title: "Failed to delete report" });
    }
  };

  useEffect(() => {
    fetchDocuments();
    fetchReports();
  }, []);

  const completedDocs = documents.filter((d) => d.status === "completed");

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <FileOutput className="h-8 w-8" />
            Research Reports
          </h1>
          <p className="text-muted-foreground mt-1">Generate and manage research reports from your documents</p>
        </div>
        <Button onClick={() => setShowGenerateDialog(true)} disabled={completedDocs.length === 0} className="gap-2">
          <Plus className="h-4 w-4" />
          Generate Report
        </Button>
      </div>

      {completedDocs.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Recent Reports</CardTitle>
            <CardDescription>{reports.length} report(s) generated</CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            {reports.length === 0 ? (
              <div className="text-center py-12">
                <FileOutput className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
                <h3 className="font-medium mb-2">No reports yet</h3>
                <p className="text-muted-foreground mb-4">Generate your first research report</p>
                <Button onClick={() => setShowGenerateDialog(true)} className="gap-2">
                  <Plus className="h-4 w-4" />
                  Generate Report
                </Button>
              </div>
            ) : (
              <ScrollArea className="max-h-[400px]">
                <div className="space-y-3 p-4">
                  {reports.map((report) => (
                    <div key={report.id} className="flex items-center gap-4 p-4 rounded-lg border border-border bg-card hover:bg-accent/30 transition-colors">
                      <div className="p-3 rounded-lg bg-purple-500/10 text-purple-500">
                        <FileOutput className="h-6 w-6" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{report.title}</p>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                          <span>{report.format.toUpperCase()}</span>
                          <span>{formatRelativeTime(report.created_at)}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button variant="ghost" size="icon" onClick={() => handleDownload(report)}>
                              <Download className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Download</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => handleDownload(report)}>
                                  <Download className="mr-2 h-4 w-4" />
                                  Download
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => handleDeleteReport(report.id)} className="text-destructive focus:text-destructive">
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
              </ScrollArea>
            )}
          </CardContent>
        </Card>
      )}

      <Dialog open={showGenerateDialog} onOpenChange={setShowGenerateDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Generate Research Report</DialogTitle>
            <DialogDescription>Configure and generate a comprehensive research report</DialogDescription>
          </DialogHeader>
          <div className="space-y-6 py-4">
            <div className="space-y-2">
              <Label htmlFor="report-title">Report Title</Label>
              <Input
                id="report-title"
                value={reportTitle}
                onChange={(e) => setReportTitle(e.target.value)}
                placeholder="e.g., Literature Review on Transformer Architectures"
              />
            </div>

            <div className="space-y-2">
              <Label>Select Documents</Label>
              <p className="text-sm text-muted-foreground">{selectedDocIds.length} of {completedDocs.length} selected</p>
              <div className="max-h-48 overflow-y-auto space-y-2">
                {completedDocs.map((doc) => (
                  <label
                    key={doc.id}
                    className={cn(
                      "flex items-center gap-3 p-3 rounded-lg border border-border cursor-pointer transition-all",
                      selectedDocIds.includes(doc.id)
                        ? "bg-primary/5 border-primary/30"
                        : "hover:bg-accent/30"
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={selectedDocIds.includes(doc.id)}
                      onChange={() =>
                        setSelectedDocIds((prev) =>
                          prev.includes(doc.id)
                            ? prev.filter((id) => id !== doc.id)
                            : [...prev, doc.id]
                        )
                      }
                      className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
                    />
                    <FileText className="h-5 w-5 text-muted-foreground" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{doc.filename}</p>
                      <p className="text-xs text-muted-foreground">{doc.page_count} pages</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <Separator />

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Format</Label>
                <div className="flex gap-2">
                  <Button
                    variant={reportFormat === "pdf" ? "secondary" : "outline"}
                    onClick={() => setReportFormat("pdf")}
                    className="flex-1"
                  >
                    PDF
                  </Button>
                  <Button
                    variant={reportFormat === "docx" ? "secondary" : "outline"}
                    onClick={() => setReportFormat("docx")}
                    className="flex-1"
                  >
                    DOCX
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Focus Area</Label>
                <Input placeholder="Optional: specific focus for the report" />
              </div>
            </div>

            <div className="space-y-3">
              <Label>Include Sections</Label>
              <div className="grid sm:grid-cols-3 gap-4">
                <Label className="flex items-center gap-2 cursor-pointer">
                  <Switch checked={includeSummaries} onCheckedChange={setIncludeSummaries} />
                  <span>Paper Summaries</span>
                </Label>
                <Label className="flex items-center gap-2 cursor-pointer">
                  <Switch checked={includeComparison} onCheckedChange={setIncludeComparison} />
                  <span>Comparison Analysis</span>
                </Label>
                <Label className="flex items-center gap-2 cursor-pointer">
                  <Switch checked={includeAnalysis} onCheckedChange={setIncludeAnalysis} />
                  <span>Research Gap Analysis</span>
                </Label>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowGenerateDialog(false)} disabled={isGenerating}>
              Cancel
            </Button>
            <Button onClick={handleGenerate} disabled={isGenerating || selectedDocIds.length === 0 || !reportTitle.trim()} loading={isGenerating} className="gap-2">
              <FileOutput className="h-4 w-4" />
              Generate Report
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

