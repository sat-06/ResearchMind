import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  MessageSquare,
  Plus,
  Trash2,
  MoreHorizontal,
  ChevronLeft,
  ArrowLeft,
  Copy,
  CheckCircle,
  AlertCircle,
  Link2,
  Loader2,
  Search,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { cn } from "@/utils/cn";
import { formatRelativeTime, truncate } from "@/utils/formatters";
import { useToast } from "@/context/ToastContext";
import { apiClient } from "@/api/client";
import { useAuth } from "@/context/AuthContext";
import type { ConversationResponse, ConversationDetailResponse, MessageResponse, SourceCitation } from "@/types";
import { MarkdownRenderer } from "@/components/ui/markdown-renderer";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: SourceCitation[];
  timestamp: Date;
}

export function ChatPage() {
  const navigate = useNavigate();
  const params = useParams();
  const { toast } = useToast();

  const [conversations, setConversations] = useState<ConversationResponse[]>([]);
  const [currentConversation, setCurrentConversation] = useState<ConversationDetailResponse | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [showNewConversationDialog, setShowNewConversationDialog] = useState(false);
  const [newConversationTitle, setNewConversationTitle] = useState("");
  const [selectedDocIds, setSelectedDocIds] = useState<number[]>([]);
  const [documents, setDocuments] = useState<Array<{ id: number; filename: string }>>([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const conversationId = params.id ? Number(params.id) : null;

  const fetchConversations = async () => {
    try {
      const convs = await apiClient.getConversationHistory(1, 50);
      setConversations(convs);
    } catch (err) {
      console.error("Failed to fetch conversations:", err);
    }
  };

  const fetchDocuments = async () => {
    try {
      const response = await apiClient.listDocuments(1, 100);
      setDocuments(response.documents.filter((d) => d.status === "completed").map((d) => ({ id: d.id, filename: d.filename })));
    } catch (err) {
      console.error("Failed to fetch documents:", err);
    }
  };

  const loadConversation = async (id: number) => {
    try {
      setIsLoading(true);
      const conv = await apiClient.getConversation(id);
      setCurrentConversation(conv);
      setMessages(
        conv.messages.map((msg) => ({
          id: String(msg.id),
          role: msg.role,
          content: msg.content,
          sources: msg.sources || [],
          timestamp: new Date(msg.created_at),
        }))
      );
      scrollToBottom();
    } catch (err) {
      toast({ type: "error", title: "Failed to load conversation" });
    } finally {
      setIsLoading(false);
    }
  };

  const createConversation = async () => {
    if (!newConversationTitle.trim()) return;
    try {
      const conv = await apiClient.createConversation({ title: newConversationTitle.trim() });
      setConversations((prev) => [conv, ...prev]);
      setCurrentConversation(null);
      setMessages([]);
      setNewConversationTitle("");
      setShowNewConversationDialog(false);
      navigate(`/chat/${conv.id}`);
    } catch (err) {
      toast({ type: "error", title: "Failed to create conversation" });
    }
  };

  const deleteConversation = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this conversation?")) return;
    try {
      await apiClient.deleteConversation(id);
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (currentConversation?.id === id) {
        setCurrentConversation(null);
        setMessages([]);
        navigate("/chat");
      }
      toast({ type: "success", title: "Conversation deleted" });
    } catch (err) {
      toast({ type: "error", title: "Failed to delete conversation" });
    }
  };

  const handleSendMessage = async () => {
    const text = inputValue.trim();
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
      const response = await apiClient.askQuestion({
        question: text,
        document_ids: selectedDocIds,
        conversation_id: currentConversation?.id,
      });

      const assistantMessage: ChatMessage = {
        id: String(response.conversation_id),
        role: "assistant",
        content: response.answer,
        sources: response.sources,
        timestamp: new Date(),
      };

      setMessages((prev) => prev.map((m) => (m.id === userMessage.id ? assistantMessage : m)));
      setCurrentConversation((prev) => prev ? { ...prev, id: response.conversation_id } : null);
      fetchConversations();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to get response";
      setMessages((prev) => [...prev, { id: `err-${Date.now()}`, role: "assistant", content: `Error: ${message}`, timestamp: new Date() }]);
      toast({ type: "error", title: "Failed to get response", message });
    } finally {
      setIsSending(false);
      scrollToBottom();
    }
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
    fetchConversations();
    fetchDocuments();
  }, []);

  useEffect(() => {
    if (conversationId) {
      loadConversation(conversationId);
    } else if (conversations.length > 0 && !currentConversation) {
      loadConversation(conversations[0].id);
    }
  }, [conversationId, conversations]);

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col">
      <div className="flex-1 flex overflow-hidden">
        <aside className="w-72 border-r border-border bg-card flex flex-col hidden lg:flex">
          <div className="p-4 border-b border-border flex items-center justify-between">
            <h3 className="font-semibold flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              Conversations
            </h3>
            <Button variant="ghost" size="icon" onClick={() => setShowNewConversationDialog(true)}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          <ScrollArea className="flex-1">
            <div className="p-4 space-y-2">
              {conversations.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <MessageSquare className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p className="text-sm">No conversations yet</p>
                  <Button variant="outline" size="sm" className="mt-2" onClick={() => setShowNewConversationDialog(true)}>
                    <Plus className="h-3 w-3 mr-1" />
                    New Chat
                  </Button>
                </div>
              ) : (
                conversations.map((conv) => (
                  <Button
                    key={conv.id}
                    variant={currentConversation?.id === conv.id ? "secondary" : "ghost"}
                    className="w-full justify-start gap-3 text-left"
                    onClick={() => navigate(`/chat/${conv.id}`)}
                  >
                    <MessageSquare className="h-4 w-4 flex-shrink-0" />
                    <div className="flex-1 min-w-0 text-left">
                      <p className="font-medium truncate">{conv.title}</p>
                      <p className="text-xs text-muted-foreground">{formatRelativeTime(conv.updated_at || conv.created_at)}</p>
                    </div>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-6 w-6">
                              <MoreHorizontal className="h-3.5 w-3.5" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => deleteConversation(conv.id)} className="text-destructive focus:text-destructive">
                              <Trash2 className="mr-2 h-3.5 w-3.5" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TooltipTrigger>
                      <TooltipContent>More options</TooltipContent>
                    </Tooltip>
                  </Button>
                ))
              )}
            </div>
          </ScrollArea>
        </aside>

        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex h-16 items-center justify-between px-4 border-b border-border bg-background">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="icon" onClick={() => navigate("/workspace")} className="lg:hidden">
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div>
                <h2 className="font-semibold">{currentConversation?.title || "New Conversation"}</h2>
                <p className="text-xs text-muted-foreground">
                  {currentConversation ? `${messages.length} messages` : "Start a new research chat"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" onClick={() => setShowNewConversationDialog(true)}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="flex-1 flex overflow-hidden">
            <ScrollArea className="flex-1 p-4">
              <div className="max-w-3xl mx-auto space-y-6">
                {messages.length === 0 && !currentConversation ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <MessageSquare className="h-16 w-16 mx-auto mb-4 opacity-30" />
                    <h3 className="text-lg font-medium mb-2">Start a new conversation</h3>
                    <p className="mb-4">Click the + button to create a new research chat</p>
                    <Button variant="outline" onClick={() => setShowNewConversationDialog(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      New Conversation
                    </Button>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <MessageSquare className="h-16 w-16 mx-auto mb-4 opacity-30" />
                    <h3 className="text-lg font-medium mb-2">No messages yet</h3>
                    <p className="mb-4">Select documents and ask a question to begin</p>
                  </div>
                ) : (
                  <>
                    {messages.map((message) => (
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
                                    className="text-xs text-muted-foreground/80 p-2 rounded bg-muted/50 hover:bg-muted transition-colors"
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

          <div className="border-t border-border bg-background p-4">
            <div className="max-w-3xl mx-auto">
              <div className="flex gap-2 mb-2">
                <label className="flex items-center gap-2 cursor-pointer text-sm">
                  <input
                    type="checkbox"
                    checked={selectedDocIds.length > 0}
                    onChange={() => {}}
                    className="h-4 w-4 rounded border-border text-primary"
                  />
                  <span>{selectedDocIds.length} document(s) selected</span>
                </label>
              </div>
              <div className="flex gap-2">
                <Textarea
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask a research question..."
                  className="flex-1 min-h-[52px] max-h-48 resize-none"
                  disabled={isSending}
                  rows={1}
                />
                <Button
                  onClick={handleSendMessage}
                  disabled={!inputValue.trim() || isSending || selectedDocIds.length === 0}
                  loading={isSending}
                  size="lg"
                  className="h-11"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground text-center mt-2">
                Press Enter to send, Shift+Enter for new line
              </p>
            </div>
          </div>
        </div>
      </div>

      <Dialog open={showNewConversationDialog} onOpenChange={setShowNewConversationDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New Conversation</DialogTitle>
            <DialogDescription>Give your conversation a title</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              value={newConversationTitle}
              onChange={(e) => setNewConversationTitle(e.target.value)}
              placeholder="e.g., Literature Review on Transformers"
              autoFocus
            />
            <div className="flex gap-2">
              <Label className="flex items-center gap-2 cursor-pointer text-sm">
                <input type="checkbox" checked={selectedDocIds.length > 0} disabled />
                <span>{selectedDocIds.length} document(s) will be included</span>
              </Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowNewConversationDialog(false)}>
              Cancel
            </Button>
            <Button onClick={createConversation} disabled={!newConversationTitle.trim()}>
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}



