import React, { useState } from 'react';
import { User, Notification } from '../types.ts';
import {
  Shield,
  Bell,
  UserCheck,
  ChevronDown,
  CheckCircle2,
  Home,
  LogOut,
  Sliders,
} from 'lucide-react';

interface Props {
  currentUser: User;
  allUsers: { id: string; username: string; fullName: string; email: string; role: 'customer' | 'admin'; status: string }[];
  notifications: Notification[];
  onSwitchUser: (userId: string) => void;
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
  activeTab: string;
  onSelectTab: (tab: string) => void;
  onOpenStatement?: () => void;
  onNavigateHome?: () => void;
  onSignOut?: () => void;
}

export const Navbar: React.FC<Props> = ({
  currentUser,
  allUsers,
  notifications,
  onSwitchUser,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  activeTab,
  onSelectTab,
  onOpenStatement,
  onNavigateHome,
  onSignOut,
}) => {
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifMenu, setShowNotifMenu] = useState(false);

  const isAdmin = currentUser.role === 'admin';
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  // Filter visible accounts in the switcher: customers only see other customer accounts
  const visibleUsers = isAdmin
    ? allUsers
    : allUsers.filter((u) => u.role === 'customer');

  return (
    <header className="sticky top-0 z-40 bg-white text-slate-900 border-b border-slate-200 shadow-2xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo & Breadcrumbs */}
          <div className="flex items-center gap-4 text-sm font-medium">
            <button
              onClick={onNavigateHome}
              className="flex items-center gap-3 hover:opacity-80 transition-opacity cursor-pointer text-left"
              title="Return to Bank Home Page"
            >
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center font-bold text-white shadow-2xs">
                M
              </div>
              <div className="flex items-center gap-1.5 font-bold tracking-tight text-slate-900 uppercase">
                <span>MERIDIAN</span>
                <span className="text-blue-600">BANK</span>
              </div>
            </button>

            <span className="text-slate-300 hidden sm:inline">/</span>

            <div className="hidden sm:flex items-center gap-2 text-xs font-semibold text-slate-500">
              {isAdmin ? (
                <>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800">
                    🛡️ Admin Backoffice
                  </span>
                  <span className="text-slate-300">/</span>
                </>
              ) : null}
              <span className="text-slate-800 capitalize font-medium">{activeTab.replace('-', ' ')}</span>
            </div>
          </div>

          {/* Right Header Controls */}
          <div className="flex items-center gap-2.5 sm:gap-3.5">
            {/* Return to Public Home Page Button */}
            {isAdmin && onNavigateHome && (
              <button
                onClick={onNavigateHome}
                className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                title="Return to Bank Home Page"
              >
                <Home className="w-3.5 h-3.5 text-slate-400" />
                <span>Bank Home</span>
              </button>
            )}

            {/* Role switch toggle only shown to Admin users */}
            {isAdmin && (
              <button
                onClick={() => {
                  const customer = allUsers.find((u) => u.role === 'customer');
                  if (customer) onSwitchUser(customer.id);
                }}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors cursor-pointer shadow-2xs"
                title="Preview Customer Online Banking View"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Customer View</span>
              </button>
            )}

            {/* Notification Bell */}
            <div className="relative">
              <button
                id="notifications-bell-btn"
                onClick={() => {
                  setShowNotifMenu(!showNotifMenu);
                  setShowUserMenu(false);
                }}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors relative cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Popover */}
              {showNotifMenu && (
                <div
                  id="notifications-popover"
                  className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white border border-slate-200 shadow-xl overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-100"
                >
                  <div className="px-4 py-3 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-900">
                        {isAdmin ? 'System Alerts & Notices' : 'Account Alerts & Notices'}
                      </span>
                      <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 font-bold border border-blue-200">
                        {unreadCount} unread
                      </span>
                    </div>
                    {unreadCount > 0 && (
                      <button
                        onClick={onMarkAllNotificationsRead}
                        className="text-[11px] text-blue-600 hover:text-blue-800 font-semibold cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-500">
                        No notifications in your inbox.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => {
                            onMarkNotificationRead(n.id);
                            if (n.link) {
                              onSelectTab(n.link.replace('/', ''));
                              setShowNotifMenu(false);
                            }
                          }}
                          className={`p-3.5 hover:bg-slate-50 transition-colors cursor-pointer text-xs ${
                            !n.isRead ? 'bg-blue-50/40' : 'opacity-75'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-semibold text-slate-900">{n.title}</span>
                            <span className="text-[10px] text-slate-400 font-mono whitespace-nowrap">
                              {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <p className="text-slate-600 mt-1 text-[11px] leading-relaxed">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Session Dropdown */}
            <div className="relative">
              <button
                id="persona-switch-btn"
                onClick={() => {
                  setShowUserMenu(!showUserMenu);
                  setShowNotifMenu(false);
                }}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                  isAdmin
                    ? 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100/70'
                    : 'bg-slate-100 text-slate-800 border-slate-200 hover:bg-slate-200'
                }`}
              >
                {isAdmin ? (
                  <Shield className="w-3.5 h-3.5 text-amber-700" />
                ) : (
                  <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                )}
                <div className="text-left">
                  <span className="font-bold block truncate max-w-[110px] sm:max-w-[140px]">
                    {currentUser.fullName}
                  </span>
                  <span className="text-[9px] uppercase tracking-wider block opacity-75 font-mono">
                    {isAdmin ? 'Bank Admin' : 'Online Banking'}
                  </span>
                </div>
                <ChevronDown className="w-3.5 h-3.5 ml-0.5 opacity-60" />
              </button>

              {/* Account Dropdown Menu */}
              {showUserMenu && (
                <div
                  id="persona-dropdown-menu"
                  className="absolute right-0 mt-2 w-72 rounded-2xl bg-white border border-slate-200 shadow-2xl py-2 z-50 animate-in fade-in zoom-in-95 duration-100"
                >
                  <div className="px-4 py-2.5 border-b border-slate-100 bg-slate-50">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      {isAdmin ? 'Active Session / Switch User' : 'Online Banking Account'}
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5 truncate">
                      {currentUser.email}
                    </p>
                  </div>

                  {visibleUsers.length > 1 && (
                    <div className="max-h-60 overflow-y-auto py-1">
                      {visibleUsers.map((u) => (
                        <button
                          key={u.id}
                          onClick={() => {
                            onSwitchUser(u.id);
                            setShowUserMenu(false);
                          }}
                          className={`w-full text-left px-4 py-2.5 flex items-center justify-between text-xs transition-colors cursor-pointer ${
                            u.id === currentUser.id
                              ? 'bg-blue-50 text-blue-700 font-semibold'
                              : 'text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <div>
                            <p className="font-medium text-slate-900 flex items-center gap-1.5">
                              {u.fullName}
                              {u.id === currentUser.id && (
                                <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 inline" />
                              )}
                            </p>
                            <p className="text-[10px] text-slate-500">{u.email}</p>
                          </div>
                          {isAdmin && (
                            <span
                              className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase ${
                                u.role === 'admin'
                                  ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                  : 'bg-blue-100 text-blue-800 border border-blue-200'
                              }`}
                            >
                              {u.role}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="p-2 border-t border-slate-100 bg-slate-50 space-y-1">
                    {isAdmin && onNavigateHome && (
                      <button
                        onClick={() => {
                          setShowUserMenu(false);
                          onNavigateHome();
                        }}
                        className="w-full py-1.5 px-3 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-200/70 flex items-center gap-2 cursor-pointer"
                      >
                        <Home className="w-3.5 h-3.5 text-slate-500" />
                        <span>Bank Home</span>
                      </button>
                    )}

                    {onSignOut && (
                      <button
                        onClick={() => {
                          setShowUserMenu(false);
                          onSignOut();
                        }}
                        className="w-full py-1.5 px-3 rounded-lg text-xs font-semibold text-rose-700 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5 text-rose-600" />
                        <span>Sign Out / Lock Session</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
