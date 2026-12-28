import React, { useState, useEffect, Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopNav } from './TopNav';
import { WorkspaceSkeleton } from '../ui/LoadingScreen';

export const AppLayout: React.FC = () => {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const location = useLocation();

  // Automatically close mobile sidebar on route navigation
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-background text-text-primary flex relative overflow-x-clip">
      {/* Subtle Ambient Background Depth */}
      <div
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        aria-hidden="true"
      >
        <div
          className="absolute -top-[280px] left-[22%] w-[680px] h-[520px] rounded-full opacity-[0.07] dark:opacity-[0.11] blur-[120px]"
          style={{
            background: 'radial-gradient(circle, var(--accent-base) 0%, transparent 70%)',
          }}
        />
        <div
          className="absolute -top-[220px] -right-[160px] w-[580px] h-[520px] rounded-full opacity-[0.05] dark:opacity-[0.08] blur-[130px]"
          style={{
            background: 'radial-gradient(circle, #3B82F6 0%, transparent 70%)',
          }}
        />
      </div>

      {/* Mobile Backdrop */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/60 backdrop-blur-[2px] lg:hidden transition-opacity"
          onClick={() => setIsMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        isMobileOpen={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
        onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
      />

      {/* Main Content Shell */}
      <div
        className={`relative z-10 flex-1 flex flex-col min-h-screen min-w-0 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] pl-0 ${
          isSidebarCollapsed ? 'lg:pl-[68px]' : 'lg:pl-[248px]'
        }`}
      >
        <TopNav
          isSidebarCollapsed={isSidebarCollapsed}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
        />

        <main className="flex-1 mt-[60px] px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto animate-fade-in">
          <Suspense fallback={<WorkspaceSkeleton />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
};
