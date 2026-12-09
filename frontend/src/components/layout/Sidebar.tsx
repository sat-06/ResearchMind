import React from "react";
import { NavLink, useLocation } from "react-router-dom";
import { cn } from "@/utils/cn";
import {
  LayoutDashboard,
  FolderKanban,
  MessageSquare,
  FileText,
  GitCompare,
  BarChart3,
  ScanEye,
  FileOutput,
  Settings,
  ChevronLeft,
  ChevronRight,
  Brain,
  BookOpen,
} from "lucide-react";
import { Button } from "../ui/button";
import { ScrollArea } from "../ui/scroll-area";
import { Separator } from "../ui/separator";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip";

interface SidebarProps {
  isCollapsed: boolean;
  onToggle: () => void;
}

const navItems = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Research Workspace", href: "/workspace", icon: Brain },
  { label: "My Documents", href: "/documents", icon: FolderKanban },
  { label: "Research Chat", href: "/chat", icon: MessageSquare },
  { label: "Paper Comparison", href: "/compare", icon: GitCompare },
  { label: "Research Analysis", href: "/analysis", icon: BarChart3 },
  { label: "Scanned Notes", href: "/notes", icon: ScanEye },
  { label: "Reports", href: "/reports", icon: FileOutput },
  { label: "Settings", href: "/settings", icon: Settings },
];

export function Sidebar({ isCollapsed, onToggle }: SidebarProps) {
  const location = useLocation();

  return (
    <aside
      className={cn(
        "flex flex-col border-r border-border bg-card transition-all duration-300 ease-in-out",
        isCollapsed ? "w-16" : "w-64"
      )}
      aria-label="Main navigation"
    >
      <div className="flex h-16 items-center justify-between px-4 border-b border-border">
        {!isCollapsed && (
          <NavLink to="/dashboard" className="flex items-center gap-2" aria-label="ResearchMind AI">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <Brain className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-semibold text-lg">ResearchMind</span>
          </NavLink>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggle}
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className={cn("h-8 w-8", isCollapsed && "justify-center")}
        >
          {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </Button>
      </div>

      <ScrollArea className="flex-1 overflow-y-auto px-2 py-4">
        <nav className="space-y-1" aria-label="Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.href;
            return isCollapsed ? (
              <Tooltip key={item.href}>
                <TooltipTrigger asChild>
                  <NavLink
                    to={item.href}
                    className={cn(
                      "relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                      "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                      isActive && "bg-primary/10 text-primary",
                      "justify-center px-2"
                    )}
                    aria-current={isActive ? "page" : undefined}
                  >
                    <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                    {isActive && (
                      <span className="absolute right-3 h-1.5 w-1.5 rounded-full bg-primary" />
                    )}
                  </NavLink>
                </TooltipTrigger>
                <TooltipContent side="right" align="center">
                  {item.label}
                </TooltipContent>
              </Tooltip>
            ) : (
              <NavLink
                key={item.href}
                to={item.href}
                className={cn(
                  "relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                  "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                  isActive && "bg-primary/10 text-primary"
                )}
                aria-current={isActive ? "page" : undefined}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
                {isActive && (
                  <span className="absolute right-3 h-1.5 w-1.5 rounded-full bg-primary" />
                )}
              </NavLink>
            );
          })}
        </nav>
      </ScrollArea>

      <div className="border-t border-border p-4">
        {!isCollapsed && (
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Quick Actions
            </p>
            <Button variant="outline" className="w-full justify-start gap-2" asChild>
              <NavLink to="/documents" className="w-full flex items-center gap-2">
                <FileText className="h-4 w-4" />
                <span>Upload Document</span>
              </NavLink>
            </Button>
            <Button variant="outline" className="w-full justify-start gap-2" asChild>
              <NavLink to="/workspace" className="w-full flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                <span>New Research Chat</span>
              </NavLink>
            </Button>
            <Button variant="outline" className="w-full justify-start gap-2" asChild>
              <NavLink to="/reports" className="w-full flex items-center gap-2">
                <FileOutput className="h-4 w-4" />
                <span>Generate Report</span>
              </NavLink>
            </Button>
          </div>
        )}
      </div>
    </aside>
  );
}
