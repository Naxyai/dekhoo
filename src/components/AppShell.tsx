import { Link, useRouterState } from "@tanstack/react-router";
import { Home, Search, Heart, Trophy, Shield, Tv, Globe2, User } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useEffect, useState, type ReactNode } from "react";
import { checkIsAdmin } from "@/lib/queries";
import { ProfileMenu } from "@/components/ProfileMenu";

const navItems = [
  { to: "/", label: "Home", icon: Home },
  { to: "/world-cup", label: "World Cup", icon: Globe2 },
  { to: "/sports", label: "Sports", icon: Trophy },
  { to: "/search", label: "Search", icon: Search },
  { to: "/favorites", label: "Favorites", icon: Heart },
  { to: "/profile", label: "Profile", icon: User },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (user) checkIsAdmin(user.id).then(setIsAdmin);
  }, [user]);

  return (
    <div className="min-h-screen pb-20 md:pb-0 md:pl-64" style={{ background: "var(--gradient-hero)" }}>
      {/* Desktop sidebar */}
      <aside className="hidden md:flex fixed left-0 top-0 bottom-0 w-64 flex-col p-6 glass z-40">
        <Link to="/" className="flex items-center gap-2 mb-10">
          <div className="size-9 rounded-lg grid place-items-center" style={{ background: "var(--gradient-primary)" }}>
            <Tv className="size-5 text-primary-foreground" />
          </div>
          <span className="text-xl font-bold tracking-tight">Dekhoo</span>
        </Link>
        <nav className="flex-1 flex flex-col gap-1">
          {navItems.map(({ to, label, icon: Icon }) => {
            const active = pathname === to || (to !== "/" && pathname.startsWith(to));
            return (
              <Link
                key={to}
                to={to}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${
                  active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className="size-5" />
                <span className="font-medium">{label}</span>
              </Link>
            );
          })}
          {isAdmin && (
            <Link
              to="/admin"
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${
                pathname.startsWith("/admin") ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <Shield className="size-5" />
              <span className="font-medium">Admin</span>
            </Link>
          )}
        </nav>
      </aside>

      {/* Top bar — profile menu lives top-right (desktop + mobile) */}
      <header className="sticky top-0 z-30 glass px-4 md:px-10 py-3 flex items-center justify-between md:justify-end">
        <Link to="/" className="flex items-center gap-2 md:hidden">
          <div className="size-8 rounded-lg grid place-items-center" style={{ background: "var(--gradient-primary)" }}>
            <Tv className="size-4 text-primary-foreground" />
          </div>
          <span className="font-bold tracking-tight">Dekhoo</span>
        </Link>
        <ProfileMenu isAdmin={isAdmin} />
      </header>

      <main className="px-4 md:px-10 py-6 md:py-10 max-w-7xl mx-auto">{children}</main>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 glass border-t border-border/40 flex overflow-x-auto px-2 py-2 gap-1 no-scrollbar">
        {[...navItems, ...(isAdmin ? [{ to: "/admin", label: "Admin", icon: Shield }] : [])].map(({ to, label, icon: Icon }) => {
          const active = pathname === to || (to !== "/" && pathname.startsWith(to));
          return (
            <Link key={to + label} to={to} className={`flex flex-col items-center gap-1 py-1.5 px-3 rounded-md text-[11px] shrink-0 min-w-[60px] ${active ? "text-primary" : "text-muted-foreground"}`}>
              <Icon className="size-5" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
