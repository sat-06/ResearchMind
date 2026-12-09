import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Brain,
  MessageSquare,
  FileText,
  Upload,
  Send,
  Paperclip,
  Copy,
  CheckCircle,
  AlertCircle,
  Loader2,
  X,
  ChevronLeft,
  ChevronRight,
  Link2,
  FileSearch,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { cn } from "@/utils/cn";
import { formatRelativeTime, truncate } from "@/utils/formatters";
import { useToast } from "@/context/ToastContext";
import { apiClient } from "@/api/client";
import { useAuth } from "@/context/AuthContext";
import type { DocumentResponse, ResearchResponse, SourceCitation, ConversationResponse, ConversationDetailResponse, MessageResponse } from "@/types";
import { MarkdownRenderer } from "@/components/ui/markdown-renderer";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: SourceCitation[];
  timestamp: Date;
  isStreaming?: boolean;
}

export function WorkspacePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { toast } = useToast();

  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [selectedDocIds, setSelectedDocIds] = useState<number[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [currentConversationId, setCurrentConversationId] = useState<number | null>(null);
  const [conversations, setConversations] = useState<ConversationResponse[]>([]);
  const [showConversationList, setShowConversationList] = useState(false);
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const fetchDocuments = async () => {
    try {
      const response = await apiClient.listDocuments(1, 50);
      setDocuments(response.documents.filter((d) => d.status === "completed"));
    } catch (err) {
      console.error("Failed to fetch documents:", err);
    }
  };

  const fetchConversations = async () => {
    try {
      const convs = await apiClient.getConversationHistory(1, 20);
      setConversations(convs);
    } catch (err) {
      console.error("Failed to fetch conversations:", err);
    }
  };

  const loadConversation = async (conversationId: number) => {
    try {
      const conv = await apiClient.getConversation(conversationId);
      setMessages(
        conv.messages.map((msg) => ({
          id: String(msg.id),
          role: msg.role,
          content: msg.content,
          sources: msg.sources || [],
          timestamp: new Date(msg.created_at),
        }))
      );
      setCurrentConversationId(conversationId);
      setShowConversationList(false);
      scrollToBottom();
    } catch (err) {
      toast({ type: "error", title: "Failed to load conversation" });
    }
  };

  const createNewConversation = () => {
    setMessages([]);
    setCurrentConversationId(null);
    setShowConversationList(false);
  };

  const handleSendMessage = async (question?: string) => {
    const text = question || inputValue.trim();
    if (!text || isSending) return;
    if (selectedDocIds.length === 0) {
      toast({ type: "warning", title: "Select documents", message: "Please select at least one document to chat with." });
      return;
    }

    setIsSending(true);
    const userMessage: ChatMessage = {
      id: `temp-${Date.now()}`,
      role: "user",
      content: text,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputValue("");
    scrollToBottom();

    try {
      const response: ResearchResponse = await apiClient.askQuestion({
        question: text,
        document_ids: selectedDocIds,
        conversation_id: currentConversationId || undefined,
      });

      const assistantMessage: ChatMessage = {
        id: String(response.conversation_id),
        role: "assistant",
        content: response.answer,
        sources: response.sources,
        timestamp: new Date(),
      };

      setMessages((prev) => prev.map((m) => (m.id === userMessage.id ? assistantMessage : m)));
      setCurrentConversationId(response.conversation_id);
      fetchConversations();
      generateSuggestedQuestions(response.answer);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to get response";
      setMessages((prev) => [...prev, { id: `err-${Date.now()}`, role: "assistant", content: `Error: ${message}`, timestamp: new Date() }]);
      toast({ type: "error", title: "Failed to get response", message });
    } finally {
      setIsSending(false);
      scrollToBottom();
    }
  };

  const generateSuggestedQuestions = (answer: string) => {
    const suggestions = [
      "Can you summarize the key findings?",
      "What methodologies were used?",
      "What are the limitations mentioned?",
      "How do these papers compare?",
      "What future work is suggested?",
    ];
    setSuggestedQuestions(suggestions.slice(0, 3));
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ type: "success", title: "Copied to clipboard" });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  useEffect(() => {
    fetchDocuments();
    fetchConversations();
  }, []);

  useEffect(() => {
    const docId = searchParams.get("doc");
    if (docId) {
      const id = Number(docId);
      const doc = documents.find((d) => d.id === id);
      if (doc && !selectedDocIds.includes(id)) {
        setSelectedDocIds((prev) => [...prev, id]);
      }
      setSearchParams({});
    }
  }, [documents, searchParams, selectedDocIds]);

  const completedDocs = documents.filter((d) => d.status === "completed");

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col">
      <div className="flex-1 flex overflow-hidden">
        <aside className="w-72 lg:w-80 border-r border-border bg-card flex flex-col hidden lg:flex">
          <div className="p-4 border-b border-border">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold flex items-center gap-2">
                <Brain className="h-5 w-5 text-primary" />
                Research Context
              </h3>
              <Button variant="ghost" size="icon" onClick={() => setShowConversationList(true)} className="lg:hidden">
                <MessageSquare className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-sm text-muted-foreground mb-3">Select documents to include in your research</p>
            <Button variant="outline" size="sm" className="w-full gap-2" asChild>
              <a href="/documents">
                <Upload className="h-4 w-4" />
                Upload More
              </a>
            </Button>
          </div>

          <ScrollArea className="flex-1">
            <div className="p-4 space-y-4">
              {completedDocs.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>No processed documents yet</p>
                  <p className="text-xs mt-1">Upload PDFs to get started</p>
                </div>
              ) : (
                <div className="space-y-2">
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
              )}
            </div>
          </ScrollArea>

          {selectedDocIds.length > 0 && (
            <div className="p-4 border-t border-border bg-muted/30">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">{selectedDocIds.length} document(s) selected</span>
                <Button variant="ghost" size="sm" onClick={() => setSelectedDocIds([])}>
                  Clear all
                </Button>
              </div>
              <div className="flex flex-wrap gap-1">
                {completedDocs.filter((d) => selectedDocIds.includes(d.id)).map((doc) => (
                  <Badge key={doc.id} variant="primary" className="gap-1">
                    {truncate(doc.filename, 20)}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        setSelectedDocIds((prev) => prev.filter((id) => id !== doc.id));
                      }}
                      className="ml-1 hover:opacity-70"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </aside>

        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex h-16 items-center justify-between px-4 border-b border-border bg-background">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="icon" onClick={() => setShowConversationList(true)} className="lg:hidden">
                <MessageSquare className="h-5 w-5" />
              </Button>
              <div>
                <h2 className="font-semibold">Research Chat</h2>
                <p className="text-xs text-muted-foreground">
                  {currentConversationId ? `Conversation #${currentConversationId}` : "New conversation"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" onClick={createNewConversation} disabled={messages.length === 0 && !currentConversationId}>
                <Sparkles className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => setShowConversationList(true)}>
                <MessageSquare className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="flex-1 flex overflow-hidden">
            <ScrollArea className="flex-1 p-4">
              <div className="max-w-3xl mx-auto space-y-6">
                {messages.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <Brain className="h-16 w-16 mx-auto mb-4 opacity-30" />
                    <h3 className="text-lg font-medium mb-2">Start your research</h3>
                    <p className="mb-4">Select documents from the sidebar and ask a question</p>
                    <div className="flex flex-wrap justify-center gap-2 max-w-md mx-auto">
                      {[
                        "What are the main contributions of these papers?",
                        "Compare the methodologies used",
                        "What are the key findings?",
                        "Identify research gaps",
                      ].map((q) => (
                        <Button
                          key={q}
                          variant="outline"
                          size="sm"
                          onClick={() => handleSendMessage(q)}
                          disabled={selectedDocIds.length === 0 || isSending}
                          className="text-left w-auto"
                        >
                          {q}
                        </Button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <>
                    {messages.map((message, index) => (
                      <div
                        key={message.id}
                        className={cn("flex gap-3 animate-in", message.role === "user" && "justify-end")}
                      >
                        <div
                          className={cn(
                            "max-w-[85%] rounded-2xl p-4",
                            message.role === "user"
                              ? "bg-primary text-primary-foreground rounded-br-sm"
                              : "bg-card border border-border rounded-bl-sm"
                          )}
                        >
                          <MarkdownRenderer content={message.content} />
                          {message.sources && message.sources.length > 0 && (
                            <div className="mt-3 pt-3 border-t border-border/50">
                              <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1">
                                <Link2 className="h-3 w-3" />
                                Sources ({message.sources.length})
                              </p>
                              <div className="space-y-1">
                                {message.sources.map((source, i) => (
                                  <div
                                    key={i}
                                    className="text-xs text-muted-foreground/80 p-2 rounded bg-muted/50 hover:bg-muted transition-colors cursor-pointer"
                                  >
                                    <span className="font-medium text-foreground">{source.document_name}</span>
                                    <span className="mx-1">•</span>
                                    <span>Page {source.page_number}</span>
                                    <span className="mx-1">•</span>
                                    <span>Chunk {source.chunk_index + 1}</span>
                                    <p className="mt-1 text-xs line-clamp-1">{source.excerpt}</p>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                          <div className="flex items-center gap-2 mt-3 pt-3 border-t border-border/30">
                            <span className="text-xs text-muted-foreground">{formatRelativeTime(message.timestamp.toISOString())}</span>
                            {message.role === "assistant" && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => copyToClipboard(message.content)}>
                                    <Copy className="h-3.5 w-3.5" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Copy response</TooltipContent>
                              </Tooltip>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}

                    {isSending && (
                      <div className="flex justify-start">
                        <div className="bg-card border border-border rounded-2xl p-4 rounded-bl-sm max-w-[85%]">
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Thinking...</span>
                          </div>
                        </div>
                      </div>
                    )}

                    <div ref={messagesEndRef} />
                  </>
                )}
              </div>
              </ScrollArea>
            </div>

          <aside className="w-72 border-l border-border bg-card hidden lg:block flex flex-col">
            <div className="p-4 border-b border-border">
              <h3 className="font-semibold flex items-center gap-2">
                <FileSearch className="h-5 w-5 text-primary" />
                Relevant Sources
              </h3>
            </div>
            <ScrollArea className="flex-1 p-4">
              {messages.length > 0 && messages[messages.length - 1]?.sources && messages[messages.length - 1].sources!.length > 0 ? (
                <div className="space-y-3">
                  {messages[messages.length - 1]!.sources!.map((source, i) => (
                    <div key={i} className="p-3 rounded-lg border border-border bg-muted/30">
                      <p className="text-xs font-medium text-primary">{source.document_name}</p>
                      <p className="text-xs text-muted-foreground">Page {source.page_number} • Chunk {source.chunk_index + 1}</p>
                      <p className="text-sm mt-1 line-clamp-3">{source.excerpt}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <FileSearch className="h-12 w-12 mx-auto mb-3 opacity-30" />
                  <p className="text-sm">Sources appear here after you ask a question</p>
                </div>
              )}
            </ScrollArea>
          </aside>
        </div>
      </div>

      <div className="border-t border-border bg-background p-4">
        <div className="max-w-3xl mx-auto">
          {suggestedQuestions.length > 0 && messages.length > 0 && (
            <div className="mb-3 flex flex-wrap gap-2">
              {suggestedQuestions.map((q) => (
                <Button
                  key={q}
                  variant="outline"
                  size="sm"
                  onClick={() => handleSendMessage(q)}
                  disabled={isSending}
                >
                  {q}
                </Button>
              ))}
            </div>
          )}

          <div className="flex gap-2">
            <Button variant="outline" size="icon" className="h-11" disabled={isSending}>
              <Paperclip className="h-4 w-4" />
            </Button>
            <Textarea
              ref={textareaRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask a research question..."
              className="flex-1 min-h-[52px] max-h-48 resize-none"
              disabled={isSending}
              rows={1}
            />
            <Button
              onClick={() => handleSendMessage()}
              disabled={!inputValue.trim() || isSending || selectedDocIds.length === 0}
              loading={isSending}
              size="lg"
              className="h-11"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
          <p className="text-xs text-muted-foreground text-center mt-2">
            {selectedDocIds.length === 0
              ? "Select documents from the sidebar to enable chat"
              : "Press Enter to send, Shift+Enter for new line"}
          </p>
        </div>
      </div>
    </div>
  );
}

