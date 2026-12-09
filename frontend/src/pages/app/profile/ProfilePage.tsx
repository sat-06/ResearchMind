import React, { useState, useEffect } from "react";
import { User, FolderKanban, MessageSquare, FileOutput, ScanEye, Calendar, Clock, Settings, Edit2, ArrowLeft, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { cn } from "@/utils/cn";
import { formatDate, formatRelativeTime } from "@/utils/formatters";
import { useToast } from "@/context/ToastContext";
import { useAuth } from "@/context/AuthContext";
import { apiClient } from "@/api/client";
import { useNavigate } from "react-router-dom";
import type { UserProfileResponse } from "@/types";

export function ProfilePage() {
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();

  const [profile, setProfile] = useState<UserProfileResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({ full_name: "", email: "" });

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const data = await apiClient.getUserProfile();
        setProfile(data);
        if (data.full_name) setEditData({ full_name: data.full_name, email: data.email });
      } catch (err) {
        console.error("Failed to fetch profile:", err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleSave = async () => {
    try {
      await apiClient.updateUserProfile(editData);
      toast({ type: "success", title: "Profile updated" });
      setIsEditing(false);
      refreshUser();
    } catch (err) {
      toast({ type: "error", title: "Failed to update profile" });
    }
  };

  const handleCancel = () => {
    if (profile) {
      setEditData({ full_name: profile.full_name || "", email: profile.email });
    }
    setIsEditing(false);
  };

  const stats = [
    { label: "Documents", value: profile?.document_count || 0, icon: FolderKanban, color: "text-blue-500", bg: "bg-blue-500/10" },
    { label: "Conversations", value: profile?.conversation_count || 0, icon: MessageSquare, color: "text-green-500", bg: "bg-green-500/10" },
    { label: "Reports", value: profile?.report_count || 0, icon: FileOutput, color: "text-purple-500", bg: "bg-purple-500/10" },
    { label: "Scanned Notes", value: profile?.scanned_note_count || 0, icon: ScanEye, color: "text-orange-500", bg: "bg-orange-500/10" },
  ];

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <Card className="h-40" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <Card key={i} className="h-24" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate("/dashboard")}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Profile</h1>
          <p className="text-muted-foreground">Manage your account and view statistics</p>
        </div>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row md:items-center gap-6">
            <div className="relative">
              <Avatar className="h-24 w-24">
                <AvatarImage src={profile?.full_name ? `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.full_name)}&background=6366f1&color=fff&size=200` : undefined} alt={profile?.full_name || "User"} />
                <AvatarFallback className="text-2xl font-bold">
                  {profile?.full_name?.[0]?.toUpperCase() || profile?.email?.[0]?.toUpperCase() || "U"}
                </AvatarFallback>
              </Avatar>
              {isEditing && (
                <Button variant="secondary" size="icon" className="absolute -bottom-2 -right-2 rounded-full h-8 w-8" onClick={() => {}}>
                  <Edit2 className="h-4 w-4" />
                </Button>
              )}
            </div>
            <div className="flex-1 text-center md:text-left">
              {isEditing ? (
                <div className="space-y-3 max-w-md mx-auto md:mx-0">
                  <div className="space-y-2">
                    <Label htmlFor="profile-name">Full Name</Label>
                    <Input
                      id="profile-name"
                      value={editData.full_name}
                      onChange={(e) => setEditData((prev) => ({ ...prev, full_name: e.target.value }))}
                      placeholder="John Doe"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="profile-email">Email</Label>
                    <Input
                      id="profile-email"
                      type="email"
                      value={editData.email}
                      onChange={(e) => setEditData((prev) => ({ ...prev, email: e.target.value }))}
                      placeholder="you@example.com"
                    />
                  </div>
                  <div className="flex gap-2 justify-center md:justify-start">
                    <Button variant="outline" onClick={handleCancel}>Cancel</Button>
                    <Button onClick={handleSave} className="gap-2">
                      <CheckCircle className="h-4 w-4" />
                      Save
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <h2 className="text-2xl font-bold">{profile?.full_name || "User"}</h2>
                  <p className="text-muted-foreground">{profile?.email}</p>
                  <div className="flex items-center justify-center md:justify-start gap-4 mt-4 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      Member since {profile?.created_at ? formatDate(profile.created_at) : "—"}
                    </span>
                    <span className="flex items-center gap-1">
                      <Settings className="h-3.5 w-3.5" />
                      <Button variant="ghost" size="sm" onClick={() => setIsEditing(true)} className="h-auto p-0 text-muted-foreground hover:text-foreground">
                        Edit profile
                      </Button>
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
                  <p className="text-3xl font-bold mt-1">{stat.value}</p>
                </div>
                <div className={cn("p-3 rounded-xl", stat.bg)}>
                  <stat.icon className={cn("h-6 w-6", stat.color)} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Account Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">User ID</p>
                <p className="font-mono text-sm">{profile?.id || "—"}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Status</p>
                <Badge variant={profile?.is_active ? "success" : "destructive"}>
                  {profile?.is_active ? "Active" : "Inactive"}
                </Badge>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Email</p>
                <p className="font-mono text-sm">{profile?.email || "—"}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Joined</p>
                <p>{profile?.created_at ? formatDate(profile.created_at) : "—"}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button variant="outline" className="w-full justify-start gap-3" onClick={() => navigate("/settings")}>
              <Settings className="h-5 w-5" />
              <span>Account Settings</span>
            </Button>
            <Button variant="outline" className="w-full justify-start gap-3" onClick={() => navigate("/documents")}>
              <FolderKanban className="h-5 w-5" />
              <span>Manage Documents</span>
            </Button>
            <Button variant="outline" className="w-full justify-start gap-3" onClick={() => navigate("/chat")}>
              <MessageSquare className="h-5 w-5" />
              <span>View Conversations</span>
            </Button>
            <Button variant="outline" className="w-full justify-start gap-3" onClick={() => navigate("/reports")}>
              <FileOutput className="h-5 w-5" />
              <span>My Reports</span>
            </Button>
            <Button variant="outline" className="w-full justify-start gap-3" onClick={() => navigate("/notes")}>
              <ScanEye className="h-5 w-5" />
              <span>Scanned Notes</span>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

