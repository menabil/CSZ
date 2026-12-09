import { useEffect } from "react";
import { NavLink, Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import Logo from "../components/Logo";
import Icon from "../components/Icon";
import ThemeToggle from "../components/ThemeToggle";
import { useStore } from "../context/StoreContext";
import { useAuth } from "../context/AuthContext";

export default function AdminLayout() {
  const { stats } = useStore();
  const { user, isAdmin, isModerator, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const allLinks = [
    ...(isAdmin
      ? [
          { to: "/admin", label: "Dashboard", mobileLabel: "Home", icon: "chart", end: true },
          { to: "/admin/orders", label: "Orders", mobileLabel: "Orders", icon: "bag", badge: stats.pendingCount },
        ]
      : []),
    {
      to: "/admin/products",
      label: "Products & Stock",
      mobileLabel: "Products",
      icon: "box",
      badge: stats.outOfStockCount > 0 ? stats.outOfStockCount : null,
      alert: true,
      end: isModerator, // default landing for moderator
    },
    ...(isAdmin
      ? [{ to: "/admin/users", label: "Users & Roles", mobileLabel: "Users", icon: "user" }]
      : []),
  ];

  return (
    <div className="min-h-screen bg-page pb-24 text-ink antialiased sm:pb-0">
      {/* Admin Top Header */}
      <header className="sticky top-0 z-30 border-b border-line bg-card/95 backdrop-blur">
        <div className="container-x flex min-h-16 flex-wrap items-center justify-between gap-x-2 gap-y-1 py-2 sm:h-16 sm:flex-nowrap sm:gap-4 sm:py-0">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <Logo />
            <span className="inline-flex max-w-[112px] items-center gap-1.5 truncate rounded-full bg-brand/10 px-2 py-0.5 text-[10px] font-semibold text-brand sm:max-w-none sm:px-2.5 sm:text-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-brand animate-pulse" />
              <span className="sm:hidden">{isAdmin ? "Admin" : "Moderator"}</span>
              <span className="hidden sm:inline">{isAdmin ? "Admin Portal" : "Moderator Panel"}</span>
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            {user && (
              <div className="flex items-center gap-1 rounded-xl px-1 py-1.5 text-xs sm:gap-2 sm:bg-tile sm:px-3">
                <span className="hidden font-semibold text-ink md:inline">{user.name}</span>
                <span className="hidden rounded-md bg-brand/10 px-1.5 py-0.5 font-bold uppercase text-[10px] text-brand sm:inline">
                  {user.role}
                </span>
                <button
                  onClick={handleLogout}
                  className="ml-1 whitespace-nowrap text-mute hover:text-red-500 text-xs font-medium"
                  title="Sign Out"
                >
                  <span className="sm:hidden">Exit</span>
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </div>
            )}
            <ThemeToggle />
            <Link
              to="/"
              className="btn-outline h-10 gap-1.5 px-2.5 text-sm font-medium sm:px-3.5"
              title="Return to Customer Storefront"
            >
              <Icon name="store" className="h-4 w-4" />
              <span className="hidden sm:inline">Storefront</span>
            </Link>
          </div>
        </div>

        {/* Admin Navigation Bar */}
        <div className="hidden border-t border-line/60 bg-tile/40 px-4 sm:block sm:px-6">
          <div className="container-x flex items-center gap-2 overflow-x-auto py-2 no-scrollbar">
            {allLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  `inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
                    isActive
                      ? "bg-brand text-onbrand shadow-soft"
                      : "text-mute hover:bg-card hover:text-ink"
                  }`
                }
              >
                <Icon name={link.icon} className="h-4 w-4" />
                <span>{link.label}</span>
                {link.badge ? (
                  <span
                    className={`ml-1 grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-xs font-bold ${
                      link.alert ? "bg-red-500 text-white" : "bg-amber-500 text-white"
                    }`}
                  >
                    {link.badge}
                  </span>
                ) : null}
              </NavLink>
            ))}
          </div>
        </div>
      </header>

      {/* Mobile App Navigation */}
      <nav
        aria-label="Admin navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgba(0,0,0,0.08)] backdrop-blur sm:hidden"
      >
        <div className="mx-auto flex max-w-lg items-stretch justify-around">
          {allLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `relative flex min-w-0 flex-1 flex-col items-center justify-center gap-1 px-1 py-2 text-[10px] font-medium transition ${
                  isActive ? "text-brand" : "text-mute"
                }`
              }
            >
              <span className="relative">
                <Icon name={link.icon} className="h-5 w-5" />
                {link.badge ? (
                  <span
                    className={`absolute -right-2 -top-1 grid h-4 min-w-4 place-items-center rounded-full px-1 text-[9px] font-bold text-white ${
                      link.alert ? "bg-red-500" : "bg-amber-500"
                    }`}
                  >
                    {link.badge}
                  </span>
                ) : null}
              </span>
              <span className="max-w-full truncate">{link.mobileLabel}</span>
            </NavLink>
          ))}
        </div>
      </nav>

      {/* Main Admin Content */}
      <main className="container-x min-w-0 py-5 sm:py-8">
        <Outlet />
      </main>

      {/* Admin Quick Footer */}
      <footer className="mt-12 border-t border-line py-6 text-center text-xs text-mute">
        CSZ Store Management Panel • Connected to Express Backend & MongoDB
      </footer>
    </div>
  );
}
