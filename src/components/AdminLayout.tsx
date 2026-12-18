import React, { useState } from 'react';
import { GlassButton } from './ui/GlassButton';
import { GlassSelect } from './ui/GlassInput';
import { useStore } from '../context/StoreContext';
import { PageRoute } from '../types/store';

interface AdminLayoutProps {
  title: string;
  subtitle: string;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({ title, subtitle, headerActions, children }) => {
  const { route, navigate, logoutAdmin, adminRole, setAdminRole } = useStore();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const navItems: { route: PageRoute; icon: string; label: string; ownerOnly?: boolean }[] = [
    { route: 'admin-dashboard', icon: 'dashboard', label: 'Executive Dashboard' },
    { route: 'admin-products', icon: 'inventory_2', label: 'Products, Variants & Cats' },
    { route: 'admin-orders', icon: 'local_shipping', label: 'Orders & Shiprocket' },
    { route: 'admin-payments', icon: 'payments', label: 'Payments & Refunds' },
    { route: 'admin-customers', icon: 'group', label: 'Customers, Consult & PoD' },
    { route: 'admin-cms', icon: 'campaign', label: 'Coupons, CMS & SEO' },
    { route: 'admin-reports', icon: 'analytics', label: 'Analytics & Reports' },
    { route: 'admin-settings', icon: 'settings', label: 'Settings & Backups', ownerOnly: true },
  ];

  const visibleNav = navItems.filter((item) => !item.ownerOnly || adminRole === 'Owner');

  const SidebarContent = (
    <>
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setMobileNavOpen(false);
              navigate('admin-dashboard');
            }}
            className="flex items-center gap-2.5 text-left"
          >
            <span className="w-10 h-10 rounded-full bg-gradient-to-br from-solar-gold/30 to-aqua/25 border border-white/80 flex items-center justify-center text-light-primary shrink-0 shadow-sm">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                wb_sunny
              </span>
            </span>
            <div className="flex flex-col">
              <span className="font-headline text-title-md text-light-on-surface whitespace-nowrap">
                Astro Logical™
              </span>
              <span className="font-label text-label-sm text-light-primary whitespace-nowrap">
                Studio Admin (17 Modules)
              </span>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close Admin Menu"
            className="lg:hidden min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl text-light-on-surface-variant hover:bg-white/80"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <nav className="flex flex-col gap-1.5" aria-label="Admin Navigation">
          {visibleNav.map((item) => {
            const active = route === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  navigate(item.route);
                }}
                className={`flex items-center gap-3 rounded-xl px-3.5 min-h-[44px] py-2 font-label text-label-lg text-left transition-all whitespace-nowrap ${
                  active
                    ? 'btn-glass-primary text-white shadow-sm'
                    : 'text-light-on-surface-variant hover:bg-white/80 hover:text-light-primary'
                }`}
              >
                <span className="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="flex flex-col gap-2.5">
        <div className="glass-subtle rounded-xl p-3 flex flex-col gap-1.5">
          <GlassSelect
            label="Active Access Role"
            value={adminRole}
            onChange={(e) => {
              const nextRole = e.target.value as 'Owner' | 'Support Staff';
              setAdminRole(nextRole);
              if (nextRole === 'Support Staff' && route === 'admin-settings') {
                navigate('admin-dashboard');
              }
            }}
            aria-label="Switch Admin Role"
          >
            <option value="Owner">Owner (Full Access)</option>
            <option value="Support Staff">Support Staff (Restricted)</option>
          </GlassSelect>
        </div>

        <GlassButton
          type="button"
          fullWidth
          size="sm"
          variant="secondary"
          rounded="xl"
          onClick={() => navigate('home')}
        >
          View Storefront
        </GlassButton>

        <div className="glass-subtle rounded-xl p-3.5 flex items-center justify-between gap-2">
          <div className="flex flex-col min-w-0">
            <span className="font-label text-label-sm text-light-on-surface truncate">
              {adminRole === 'Owner' ? 'Maniesh RK' : 'Operations Desk'}
            </span>
            <span className="font-mono text-mono-sm text-light-on-surface-variant">{adminRole}</span>
          </div>
          <GlassButton
            type="button"
            size="icon"
            variant="danger"
            onClick={logoutAdmin}
            aria-label="Sign out"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              logout
            </span>
          </GlassButton>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen flex text-light-on-surface">
      <aside className="hidden lg:flex w-72 shrink-0 min-h-screen glass-card border-y-0 border-l-0 rounded-none p-5 flex-col justify-between gap-6 sticky top-0 h-screen overflow-y-auto">
        {SidebarContent}
      </aside>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-space-black/60 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] glass-modal h-full p-5 flex flex-col justify-between gap-6 overflow-y-auto">
            {SidebarContent}
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 glass-header min-h-20 py-3 px-3 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open Admin Menu"
              className="lg:hidden inline-flex items-center justify-center min-w-[42px] min-h-[42px] rounded-xl glass-card text-light-on-surface shrink-0"
            >
              <span className="material-symbols-outlined text-title-md">menu</span>
            </button>
            <div className="min-w-0">
              <h1 className="font-headline text-title-lg sm:text-headline-md text-light-on-surface truncate">
                {title}
              </h1>
              <p className="font-body text-xs sm:text-body-md text-light-on-surface-variant truncate">{subtitle}</p>
            </div>
          </div>
          {headerActions && <div className="flex flex-wrap items-center gap-2 sm:gap-3 shrink-0">{headerActions}</div>}
        </header>

        <main className="px-3 sm:px-6 lg:px-8 py-5 sm:py-8 flex flex-col gap-6">{children}</main>
      </div>
    </div>
  );
};
