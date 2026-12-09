import React, { useState, useEffect } from "react";
import { Settings, User, Shield, Palette, Bell, Database, Download, Upload, Trash2, AlertCircle, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { cn } from "@/utils/cn";
import { useToast } from "@/context/ToastContext";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { apiClient } from "@/api/client";

export function SettingsPage() {
  const { user, updateProfile } = useAuth();
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState("profile");
  const [isSaving, setIsSaving] = useState(false);
  const [profileData, setProfileData] = useState({ full_name: "", email: "" });
  const [passwordData, setPasswordData] = useState({ current: "", new: "", confirm: "" });
  const [notifications, setNotifications] = useState({ email: true, push: false, weekly: true });

  useEffect(() => {
    if (user) {
      setProfileData({ full_name: user.full_name || "", email: user.email });
    }
  }, [user]);

  const handleProfileSave = async () => {
    setIsSaving(true);
    try {
      await updateProfile(profileData);
      toast({ type: "success", title: "Profile updated" });
    } catch (err) {
      toast({ type: "error", title: "Failed to update profile" });
    } finally {
      setIsSaving(false);
    }
  };

  const handlePasswordChange = async () => {
    if (passwordData.new !== passwordData.confirm) {
      toast({ type: "error", title: "Passwords don't match" });
      return;
    }
    if (passwordData.new.length < 8) {
      toast({ type: "error", title: "Password too short", message: "Must be at least 8 characters" });
      return;
    }
    // Note: Backend doesn't have password change endpoint yet
    toast({ type: "info", title: "Feature coming soon", message: "Password change will be available in a future update" });
  };

  const handleThemeChange = (newTheme: "dark" | "light" | "system") => {
    setTheme(newTheme);
    toast({ type: "success", title: "Theme updated" });
  };

  const handleExportData = async () => {
    toast({ type: "info", title: "Feature coming soon", message: "Data export will be available in a future update" });
  };

  const handleDeleteAccount = () => {
    if (window.confirm("Are you sure you want to delete your account? This action cannot be undone.")) {
      toast({ type: "info", title: "Feature coming soon", message: "Account deletion will be available in a future update" });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
          <Settings className="h-8 w-8" />
          Settings
        </h1>
        <p className="text-muted-foreground mt-1">Manage your account and preferences</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="profile" className="gap-2">
            <User className="h-4 w-4" />
            Profile
          </TabsTrigger>
          <TabsTrigger value="appearance" className="gap-2">
            <Palette className="h-4 w-4" />
            Appearance
          </TabsTrigger>
          <TabsTrigger value="notifications" className="gap-2">
            <Bell className="h-4 w-4" />
            Notifications
          </TabsTrigger>
          <TabsTrigger value="danger" className="gap-2">
            <Shield className="h-4 w-4" />
            Security
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="py-6">
          <Card>
            <CardHeader>
              <CardTitle>Profile Information</CardTitle>
              <CardDescription>Update your personal information</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="full_name">Full Name</Label>
                <Input
                  id="full_name"
                  value={profileData.full_name}
                  onChange={(e) => setProfileData((prev) => ({ ...prev, full_name: e.target.value }))}
                  placeholder="John Doe"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={profileData.email}
                  onChange={(e) => setProfileData((prev) => ({ ...prev, email: e.target.value }))}
                  placeholder="you@example.com"
                />
              </div>
            </CardContent>
            <CardFooter className="flex justify-end">
              <Button onClick={handleProfileSave} loading={isSaving} className="gap-2">
                <CheckCircle className="h-4 w-4" />
                Save Changes
              </Button>
            </CardFooter>
          </Card>

          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Change Password</CardTitle>
              <CardDescription>Update your account password</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="current_password">Current Password</Label>
                <Input id="current_password" type="password" value={passwordData.current} onChange={(e) => setPasswordData((prev) => ({ ...prev, current: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="new_password">New Password</Label>
                <Input id="new_password" type="password" value={passwordData.new} onChange={(e) => setPasswordData((prev) => ({ ...prev, new: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm_password">Confirm New Password</Label>
                <Input id="confirm_password" type="password" value={passwordData.confirm} onChange={(e) => setPasswordData((prev) => ({ ...prev, confirm: e.target.value }))} />
              </div>
            </CardContent>
            <CardFooter className="flex justify-end">
              <Button onClick={handlePasswordChange} variant="outline" className="gap-2">
                <Shield className="h-4 w-4" />
                Update Password
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>

        <TabsContent value="appearance" className="py-6">
          <Card>
            <CardHeader>
              <CardTitle>Theme</CardTitle>
              <CardDescription>Choose your preferred color scheme</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {["dark", "light", "system"].map((t) => (
                <Button
                  key={t}
                  variant={theme === t ? "secondary" : "outline"}
                  className="w-full justify-start gap-4"
                  onClick={() => handleThemeChange(t as "dark" | "light" | "system")}
                >
                  <div className="flex-1 text-left">
                    <p className="font-medium capitalize">{t}</p>
                    <p className="text-sm text-muted-foreground">
                      {t === "dark" ? "Dark mode" : t === "light" ? "Light mode" : "Follow system setting"}
                    </p>
                  </div>
                  {theme === t && <CheckCircle className="h-5 w-5 text-primary" />}
                </Button>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="py-6">
          <Card>
            <CardHeader>
              <CardTitle>Email Notifications</CardTitle>
              <CardDescription>Configure when you receive email updates</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Label className="flex items-center justify-between cursor-pointer">
                <div>
                  <p className="font-medium">Email notifications</p>
                  <p className="text-sm text-muted-foreground">Receive email updates about your research</p>
                </div>
                <Switch checked={notifications.email} onCheckedChange={(v) => setNotifications((prev) => ({ ...prev, email: v }))} />
              </Label>
              <Separator />
              <Label className="flex items-center justify-between cursor-pointer">
                <div>
                  <p className="font-medium">Weekly digest</p>
                  <p className="text-sm text-muted-foreground">Summary of your research activity</p>
                </div>
                <Switch checked={notifications.weekly} onCheckedChange={(v) => setNotifications((prev) => ({ ...prev, weekly: v }))} />
              </Label>
              <Separator />
              <Label className="flex items-center justify-between cursor-pointer">
                <div>
                  <p className="font-medium">Push notifications</p>
                  <p className="text-sm text-muted-foreground">Browser notifications for completed tasks</p>
                </div>
                <Switch checked={notifications.push} onCheckedChange={(v) => setNotifications((prev) => ({ ...prev, push: v }))} />
              </Label>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="danger" className="py-6">
          <Card className="border-destructive/30 bg-destructive/5">
            <CardHeader>
              <CardTitle className="text-destructive flex items-center gap-2">
                <AlertCircle className="h-5 w-5" />
                Danger Zone
              </CardTitle>
              <CardDescription>Irreversible actions that permanently affect your account</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Export your data</p>
                    <p className="text-sm text-muted-foreground">Download all your documents, conversations, and reports</p>
                  </div>
                  <Button variant="outline" onClick={handleExportData} className="gap-2">
                    <Download className="h-4 w-4" />
                    Export Data
                  </Button>
                </div>
              </div>
              <Separator />
              <div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-destructive">Delete account</p>
                    <p className="text-sm text-muted-foreground">Permanently delete your account and all associated data</p>
                  </div>
                  <Button variant="destructive" onClick={handleDeleteAccount} className="gap-2">
                    <Trash2 className="h-4 w-4" />
                    Delete Account
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

