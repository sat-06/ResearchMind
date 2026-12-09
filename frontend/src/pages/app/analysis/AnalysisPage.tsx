import React, { useState, useEffect } from "react";
import { BarChart3, FileText, CheckCircle, Loader2, AlertCircle, Lightbulb, BookOpen, Zap, Target, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { cn } from "@/utils/cn";
import { formatRelativeTime } from "@/utils/formatters";
import { useToast } from "@/context/ToastContext";
import { apiClient } from "@/api/client";
import { useAuth } from "@/context/AuthContext";
import type { DocumentResponse, AnalysisResponse } from "@/types";
import { MarkdownRenderer } from "@/components/ui/markdown-renderer";

const analysisCategories = [
  { key: "themes", label: "Research Themes", icon: BookOpen, color: "text-blue-500" },
  { key: "methodologies", label: "Methodologies", icon: Target, color: "text-green-500" },
  { key: "findings", label: "Key Findings", icon: Zap, color: "text-purple-500" },
  { key: "limitations", label: "Limitations", icon: AlertCircle, color: "text-orange-500" },
  { key: "research_gaps", label: "Research Gaps", icon: Lightbulb, color: "text-red-500" },
];

export function AnalysisPage() {
  const { toast } = useToast();

  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [selectedDocIds, setSelectedDocIds] = useState<number[]>([]);
  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [focus, setFocus] = useState("");

  const fetchDocuments = async () => {
    try {
      const response = await apiClient.listDocuments(1, 50);
      setDocuments(response.documents.filter((d) => d.status === "completed"));
    } catch (err) {
      console.error("Failed to fetch documents:", err);
    }
  };

  const handleAnalyze = async () => {
    if (selectedDocIds.length === 0) {
      toast({ type: "warning", title: "Select documents", message: "Please select at least one document to analyze." });
      return;
    }

    setIsAnalyzing(true);
    try {
      const result = await apiClient.analyzeDocuments({ document_ids: selectedDocIds, focus: focus || undefined });
      setAnalysis(result);
      toast({ type: "success", title: "Analysis complete" });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Analysis failed";
      toast({ type: "error", title: "Analysis failed", message });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const renderAnalysisItems = (items: string[], emptyMessage: string) => {
    if (!items || items.length === 0) {
      return <p className="text-muted-foreground text-center py-8">{emptyMessage}</p>;
    }
    return (
      <div className="space-y-3">
        {items.map((item, index) => (
          <div key={index} className="p-4 rounded-lg border border-border bg-card">
            <MarkdownRenderer content={item} />
          </div>
        ))}
      </div>
    );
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
            <BarChart3 className="h-8 w-8" />
            Research Analysis
          </h1>
          <p className="text-muted-foreground mt-1">Analyze themes, methodologies, findings, and gaps across your papers</p>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle>Select Papers for Analysis</CardTitle>
              <CardDescription>Choose 1-10 completed documents to analyze</CardDescription>
            </div>
            <Button
              onClick={handleAnalyze}
              disabled={selectedDocIds.length === 0 || isAnalyzing}
              loading={isAnalyzing}
              className="gap-2"
            >
              <BarChart3 className="h-4 w-4" />
              Analyze
            </Button>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          {completedDocs.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
              <h3 className="font-medium mb-2">No completed documents</h3>
              <p className="text-muted-foreground mb-4">Upload and process PDFs to enable analysis</p>
            </div>
          ) : (
            <div className="space-y-4">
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

              <div className="space-y-2">
                <label className="block text-sm font-medium">Analysis Focus (Optional)</label>
                <Textarea
                  value={focus}
                  onChange={(e) => setFocus(e.target.value)}
                  placeholder="e.g., Focus on methodology comparison, or identify gaps in evaluation metrics..."
                  rows={2}
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {analysis && (
        <Card>
          <CardHeader className="pb-2">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <CardTitle>Analysis Results</CardTitle>
                <CardDescription>
                  Analyzed {analysis.document_ids.length} documents • {formatRelativeTime(analysis.created_at)}
                </CardDescription>
              </div>
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <Tabs defaultValue="themes" className="w-full">
              <TabsList className="grid w-full grid-cols-5">
                {analysisCategories.map((cat) => (
                  <TabsTrigger key={cat.key} value={cat.key} className="gap-2 py-2">
                    <cat.icon className={cn("h-4 w-4", cat.color)} />
                    <span>{cat.label}</span>
                  </TabsTrigger>
                ))}
              </TabsList>

              <TabsContent value="themes" className="py-4">
                {renderAnalysisItems(analysis.themes, "No research themes identified")}
              </TabsContent>
              <TabsContent value="methodologies" className="py-4">
                {renderAnalysisItems(analysis.methodologies, "No methodologies identified")}
              </TabsContent>
              <TabsContent value="findings" className="py-4">
                {renderAnalysisItems(analysis.findings, "No key findings identified")}
              </TabsContent>
              <TabsContent value="limitations" className="py-4">
                {renderAnalysisItems(analysis.limitations, "No limitations identified")}
              </TabsContent>
              <TabsContent value="research_gaps" className="py-4">
                {renderAnalysisItems(analysis.research_gaps, "No research gaps identified")}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      )}

      {!analysis && completedDocs.length > 0 && selectedDocIds.length > 0 && (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="pt-6 pb-6 text-center">
            <BarChart3 className="h-12 w-12 text-primary mx-auto mb-4" />
            <h3 className="font-semibold mb-2">Ready to Analyze</h3>
            <p className="text-muted-foreground mb-4">{selectedDocIds.length} document(s) selected</p>
            <Button onClick={handleAnalyze} loading={isAnalyzing} className="gap-2">
              <BarChart3 className="h-4 w-4" />
              Run Analysis
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

import { Textarea } from "@/components/ui/textarea";

