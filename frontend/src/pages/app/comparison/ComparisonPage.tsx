import React, { useState, useEffect } from "react";
import { GitCompare, FileText, CheckCircle, Loader2, AlertCircle, Trash2, Download, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { cn } from "@/utils/cn";
import { formatRelativeTime } from "@/utils/formatters";
import { useToast } from "@/context/ToastContext";
import { apiClient } from "@/api/client";
import { useAuth } from "@/context/AuthContext";
import type { DocumentResponse, ComparisonResponse, ComparisonSection } from "@/types";
import { MarkdownRenderer } from "@/components/ui/markdown-renderer";

export function ComparisonPage() {
  const { toast } = useToast();

  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [selectedDocIds, setSelectedDocIds] = useState<number[]>([]);
  const [comparison, setComparison] = useState<ComparisonResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isComparing, setIsComparing] = useState(false);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());

  const fetchDocuments = async () => {
    try {
      const response = await apiClient.listDocuments(1, 50);
      setDocuments(response.documents.filter((d) => d.status === "completed"));
    } catch (err) {
      console.error("Failed to fetch documents:", err);
    }
  };

  const handleCompare = async () => {
    if (selectedDocIds.length < 2) {
      toast({ type: "warning", title: "Select at least 2 documents", message: "Please select 2 or more documents to compare." });
      return;
    }

    setIsComparing(true);
    try {
      const result = await apiClient.compareDocuments({ document_ids: selectedDocIds });
      setComparison(result);
      toast({ type: "success", title: "Comparison complete" });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Comparison failed";
      toast({ type: "error", title: "Comparison failed", message });
    } finally {
      setIsComparing(false);
    }
  };

  const toggleSection = (category: string) => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(category)) next.delete(category);
      else next.add(category);
      return next;
    });
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const completedDocs = documents.filter((d) => d.status === "completed");

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <GitCompare className="h-8 w-8" />
            Paper Comparison
          </h1>
          <p className="text-muted-foreground mt-1">Compare multiple research papers across key dimensions</p>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle>Select Papers to Compare</CardTitle>
              <CardDescription>Choose 2-10 completed documents for comparison</CardDescription>
            </div>
            <Button
              onClick={handleCompare}
              disabled={selectedDocIds.length < 2 || isComparing}
              loading={isComparing}
              className="gap-2"
            >
              <GitCompare className="h-4 w-4" />
              Compare
            </Button>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          {completedDocs.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
              <h3 className="font-medium mb-2">No completed documents</h3>
              <p className="text-muted-foreground mb-4">Upload and process PDFs to enable comparison</p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span>{selectedDocIds.length} of {completedDocs.length} selected</span>
                {selectedDocIds.length > 0 && (
                  <Button variant="ghost" size="sm" onClick={() => setSelectedDocIds([])}>
                    Clear all
                  </Button>
                )}
              </div>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {completedDocs.map((doc) => (
                  <label
                    key={doc.id}
                    className={cn(
                      "flex items-start gap-3 p-3 rounded-lg border border-border cursor-pointer transition-all",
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
                      className="h-4 w-4 rounded border-border text-primary focus:ring-primary mt-0.5"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{doc.filename}</p>
                      <p className="text-xs text-muted-foreground">{doc.page_count} pages</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {comparison && (
        <Card>
          <CardHeader className="pb-2">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <CardTitle>Comparison Results</CardTitle>
                <CardDescription>
                  Analyzed {comparison.document_ids.length} documents • {formatRelativeTime(comparison.created_at)}
                </CardDescription>
              </div>
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <ScrollArea className="max-h-[600px]">
              <div className="space-y-4">
                {comparison.comparison.map((section, index) => {
                  const isExpanded = expandedSections.has(section.category);
                  return (
                    <div key={index} className="border border-border rounded-xl overflow-hidden">
                      <Button
                        variant="ghost"
                        className="w-full justify-between p-4"
                        onClick={() => toggleSection(section.category)}
                      >
                        <div className="flex items-center gap-3">
                          <Badge variant="primary">{section.category}</Badge>
                          <span className="font-medium">{section.category}</span>
                        </div>
                        {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </Button>
                      {isExpanded && (
                        <div className="p-4 border-t border-border">
                          <MarkdownRenderer content={section.analysis} />
                          {section.papers && Object.keys(section.papers).length > 0 && (
                            <div className="mt-4 overflow-x-auto">
                              <table className="w-full text-sm">
                                <thead>
                                  <tr className="border-b border-border text-left text-xs text-muted-foreground">
                                    <th className="pb-2">Paper</th>
                                    {Object.keys(section.papers).map((key) => (
                                      <th key={key} className="pb-2 px-2">{key}</th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                  {Object.entries(section.papers[Object.keys(section.papers)[0]] || {}).map(([aspect], i) => (
                                    <tr key={i} className={i % 2 === 0 ? "bg-muted/30" : ""}>
                                      <td className="py-2 font-medium text-sm">{aspect}</td>
                                      {Object.entries(section.papers).map(([paper, data]) => (
                                        <td key={paper} className="py-2 px-2 text-xs">
                                          {(data as Record<string, string>)[aspect] || "—"}
                                        </td>
                                      ))}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

