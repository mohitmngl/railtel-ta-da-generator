"use client"

import * as React from "react"
import { LayoutDashboard, Users, ClipboardList, BarChart3, Settings, TrainFront } from "lucide-react"
import { cn } from "@/lib/utils"

const navItems = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "employees", label: "Employees", icon: Users },
  { id: "movements", label: "Movement Entry", icon: ClipboardList },
  { id: "reports", label: "Reports", icon: BarChart3 },
  { id: "rates", label: "Rate Config", icon: Settings },
]

export function AppSidebar({ screen, onNavigate, collapsed, onToggleCollapse }) {
  return (
    <aside
      className={cn(
        "fixed top-0 left-0 z-40 h-screen border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-all duration-300 flex flex-col",
        collapsed ? "w-16" : "w-60"
      )}
    >
      {/* Brand */}
      <div className={cn(
        "flex items-center border-b border-sidebar-border transition-all duration-300",
        collapsed ? "h-14 justify-center px-2" : "h-16 px-4"
      )}>
        <div className="flex items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-600">
            <TrainFront className="size-5 text-white" />
          </div>
          {!collapsed && (
            <div className="flex flex-col leading-tight">
              <span className="text-sm font-semibold tracking-wide text-foreground">RailTel</span>
              <span className="text-[10px] uppercase tracking-widest text-muted-foreground">TA/DA Generator</span>
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-2 py-3">
        <ul className="flex flex-col gap-1">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = screen === item.id
            return (
              <li key={item.id}>
                <button
                  onClick={() => onNavigate(item.id)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                    collapsed ? "justify-center px-2" : "",
                    isActive
                      ? "bg-brand-50 text-brand-700"
                      : "text-foreground/70 hover:bg-sidebar-accent hover:text-foreground"
                  )}
                  title={collapsed ? item.label : undefined}
                >
                  <Icon className={cn("size-[18px] shrink-0")} />
                  {!collapsed && <span>{item.label}</span>}
                </button>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Collapse toggle */}
      <div className="border-t border-sidebar-border p-2">
        <button
          onClick={onToggleCollapse}
          className="flex w-full items-center justify-center rounded-lg py-2 text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <svg
            className={cn("size-4 transition-transform duration-300", collapsed ? "rotate-180" : "")}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
      </div>
    </aside>
  )
}
