import React, { useState, useEffect, useRef } from "react";
import { ScanEye, Upload, Image, Edit2, Trash2, MoreHorizontal, CheckCircle, Loader2, AlertCircle, Download, Copy, Camera, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/utils/cn";
import { formatRelativeTime, formatFileSize } from "@/utils/formatters";
import { useToast } from "@/context/ToastContext";
import { apiClient } from "@/api/client";
import { useAuth } from "@/context/AuthContext";
import type { ScannedNoteResponse } from "@/types";

export function NotesPage() {
  const { toast } = useToast();

  const [notes, setNotes] = useState<ScannedNoteResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<number | null>(null);
  const [editedText, setEditedText] = useState("");
  const [showCamera, setShowCamera] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const fetchNotes = async () => {
    try {
      const response = await apiClient.listScannedNotes(1, 50);
      setNotes(response);
    } catch (err) {
      console.error("Failed to fetch notes:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileSelect = (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast({ type: "error", title: "Invalid file type", message: "Please select an image file" });
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      toast({ type: "error", title: "File too large", message: "Maximum file size is 50MB" });
      return;
    }
    setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    setUploadProgress(0);
    try {
      const note = await apiClient.uploadScannedNote(selectedFile, (progress) => setUploadProgress(progress));
      setNotes((prev) => [note, ...prev]);
      toast({ type: "success", title: "Note uploaded", message: "OCR processing started" });
      setSelectedFile(null);
      setUploadProgress(0);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Upload failed";
      toast({ type: "error", title: "Upload failed", message });
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteNote = async (noteId: number) => {
    if (!window.confirm("Are you sure you want to delete this note?")) return;
    try {
      await apiClient.deleteScannedNote(noteId);
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
      toast({ type: "success", title: "Note deleted" });
    } catch (err) {
      toast({ type: "error", title: "Failed to delete note" });
    }
  };

  const handleEditText = async (noteId: number, text: string) => {
    try {
      await apiClient.updateScannedNote(noteId, { extracted_text: text });
      setNotes((prev) => prev.map((n) => (n.id === noteId ? { ...n, extracted_text: text } : n)));
      setEditingNoteId(null);
      toast({ type: "success", title: "Text updated" });
    } catch (err) {
      toast({ type: "error", title: "Failed to update text" });
    }
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setShowCamera(true);
    } catch (err) {
      toast({ type: "error", title: "Camera access denied", message: "Please allow camera access to capture notes" });
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop());
      setCameraStream(null);
    }
    setShowCamera(false);
  };

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(video, 0, 0);
      canvas.toBlob((blob) => {
        if (blob) {
          const file = new File([blob], `note-${Date.now()}.jpg`, { type: "image/jpeg" });
          handleFileSelect(file);
          stopCamera();
        }
      }, "image/jpeg", 0.9);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ type: "success", title: "Copied to clipboard" });
  };

  useEffect(() => {
    fetchNotes();
  }, []);

  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [cameraStream]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <ScanEye className="h-8 w-8" />
            Scanned Notes
          </h1>
          <p className="text-muted-foreground mt-1">Upload and OCR handwritten or printed research notes</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={startCamera} className="gap-2">
            <Camera className="h-4 w-4" />
            Capture
          </Button>
          <Button onClick={() => document.getElementById("file-upload")?.click()} className="gap-2">
            <Upload className="h-4 w-4" />
            Upload Image
          </Button>
        </div>
      </div>

      <input
        id="file-upload"
        type="file"
        accept="image/*"
        onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
        className="hidden"
      />

      {selectedFile && (
        <Card className="border-primary/30 bg-primary/5">
          <CardHeader className="pb-2">
            <CardTitle>Ready to Upload</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="flex items-center gap-4 p-4">
              <div className="relative h-24 w-32 flex-shrink-0 rounded-lg overflow-hidden bg-muted">
                <img src={URL.createObjectURL(selectedFile)} alt="Preview" className="h-full w-full object-cover" />
              </div>
              <div className="flex-1">
                <p className="font-medium">{selectedFile.name}</p>
                <p className="text-sm text-muted-foreground">{formatFileSize(selectedFile.size)}</p>
              </div>
              <Progress value={uploadProgress} className="w-40 h-2" />
              <Button onClick={handleUpload} disabled={isUploading} loading={isUploading} className="h-10">
                {isUploading ? "Uploading..." : "Upload & OCR"}
              </Button>
              <Button variant="ghost" size="icon" onClick={() => setSelectedFile(null)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {showCamera && (
        <Dialog open={showCamera} onOpenChange={setShowCamera}>
          <DialogContent className="max-w-md p-0 overflow-hidden">
            <div className="relative aspect-video bg-black">
              <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
              <canvas ref={canvasRef} className="hidden" />
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                <Button variant="secondary" onClick={stopCamera} className="gap-2">
                  <X className="h-4 w-4" />
                  Cancel
                </Button>
                <Button onClick={capturePhoto} className="gap-2">
                  <Camera className="h-4 w-4" />
                  Capture
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      <Card>
        <CardHeader className="pb-2">
          <CardTitle>Your Notes</CardTitle>
          <CardDescription>{notes.length} scanned note(s)</CardDescription>
        </CardHeader>
        <CardContent className="pt-0">
          {isLoading ? (
            <div className="space-y-4 p-4" aria-busy="true">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="animate-pulse flex items-center gap-4 p-4">
                  <div className="h-24 w-32 rounded-lg bg-muted" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-3/4 bg-muted rounded" />
                    <div className="h-3 w-1/2 bg-muted rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : notes.length === 0 ? (
            <div className="text-center py-16">
              <ScanEye className="h-16 w-16 text-muted-foreground/50 mx-auto mb-4" />
              <h3 className="font-medium mb-2">No scanned notes yet</h3>
              <p className="text-muted-foreground mb-4">Upload images or capture photos of your handwritten notes</p>
              <div className="flex gap-2 justify-center">
                <Button variant="outline" onClick={startCamera} className="gap-2">
                  <Camera className="h-4 w-4" />
                  Capture Photo
                </Button>
                <Button onClick={() => document.getElementById("file-upload")?.click()} className="gap-2">
                  <Upload className="h-4 w-4" />
                  Upload Image
                </Button>
              </div>
            </div>
          ) : (
            <ScrollArea className="max-h-[600px]">
              <div className="space-y-4 p-4">
                {notes.map((note) => (
                  <div key={note.id} className="flex gap-4 p-4 rounded-lg border border-border bg-card">
                    <div className="relative h-24 w-32 flex-shrink-0 rounded-lg overflow-hidden bg-muted">
                      <img src={note.image_path} alt={note.extracted_text?.slice(0, 50) || "Note"} className="h-full w-full object-cover" />
                      <Badge
                        variant={note.status === "completed" ? "success" : note.status === "processing" ? "primary" : "destructive"}
                        className="absolute top-2 right-2"
                      >
                        {note.status}
                      </Badge>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <p className="text-sm font-medium text-muted-foreground">Note #{note.id}</p>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => copyToClipboard(note.extracted_text || "")} disabled={!note.extracted_text}>
                                  <Copy className="mr-2 h-4 w-4" />
                                  Copy Text
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => {
                                    setEditedText(note.extracted_text || "");
                                    setEditingNoteId(note.id);
                                  }}
                                  disabled={note.status !== "completed"}
                                >
                                  <Edit2 className="mr-2 h-4 w-4" />
                                  Edit Text
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => handleDeleteNote(note.id)} className="text-destructive focus:text-destructive">
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TooltipTrigger>
                          <TooltipContent>More options</TooltipContent>
                        </Tooltip>
                      </div>
                      {editingNoteId === note.id ? (
                        <div className="space-y-2">
                          <Textarea
                            value={editedText}
                            onChange={(e) => setEditedText(e.target.value)}
                            rows={4}
                            placeholder="Edit extracted text..."
                          />
                          <div className="flex gap-2">
                            <Button onClick={() => handleEditText(note.id, editedText)} className="gap-2" size="sm">
                              <CheckCircle className="h-3.5 w-3.5" />
                              Save
                            </Button>
                            <Button variant="outline" onClick={() => setEditingNoteId(null)} className="gap-2" size="sm">
                              <X className="h-3.5 w-3.5" />
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : note.extracted_text ? (
                        <div className="prose prose-sm prose-invert max-w-none">
                          <p className="whitespace-pre-wrap text-sm">{note.extracted_text}</p>
                        </div>
                      ) : note.status === "processing" ? (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Processing OCR...</span>
                        </div>
                      ) : note.status === "failed" ? (
                        <div className="flex items-center gap-2 text-sm text-destructive">
                          <AlertCircle className="h-4 w-4" />
                          <span>OCR processing failed</span>
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground">No text extracted</p>
                      )}
                      <p className="text-xs text-muted-foreground mt-2">{formatRelativeTime(note.created_at)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

