import { Link, useLocation } from "wouter";
import { Home, Scale, DollarSign, Wallet, Clock, FileText, MoreHorizontal, Settings, LogOut } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export function BottomNav() {
  const [location, setLocation] = useLocation();
  const { t } = useTranslation();
  const { toast } = useToast();
  
  // Get current user role from localStorage
  const userStr = localStorage.getItem("user");
  const user = userStr ? JSON.parse(userStr) : null;
  const isOwner = user?.role === "rc_owner";

  // Logout mutation
  const logoutMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/auth/logout");
    },
    onSuccess: () => {
      // Clear localStorage
      localStorage.removeItem("user");
      // Redirect to login
      setLocation("/");
      toast({
        title: "Success",
        description: "Logged out successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to logout",
        variant: "destructive",
      });
    },
  });

  // Primary navigation items (always visible)
  const primaryNavItems = [
    { icon: Home, label: t("nav.dashboard"), href: "/dashboard", testId: "nav-dashboard" },
    { icon: Scale, label: t("nav.buyer"), href: "/buyer", testId: "nav-buyer" },
    { icon: DollarSign, label: t("nav.cashier"), href: "/cashier", testId: "nav-cashier" },
    { icon: Wallet, label: t("nav.cashDrawer"), href: "/cash-drawer", testId: "nav-cash-drawer" },
  ];

  // Secondary navigation items (in overflow menu)
  const secondaryNavItems = [
    { icon: Clock, label: t("nav.timeCard"), href: "/time-card", testId: "nav-time-card" },
    { icon: FileText, label: t("nav.reports"), href: "/reports", testId: "nav-reports" },
    ...(isOwner ? [{ icon: Settings, label: t("nav.ownerConsole"), href: "/owner-console", testId: "nav-owner-console" }] : []),
  ];

  const allNavItems = [...primaryNavItems, ...secondaryNavItems];
  const isSecondaryActive = secondaryNavItems.some(item => location === item.href);

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card border-t-2 border-primary md:hidden z-50 safe-area-inset-bottom">
      <div className="flex justify-around items-center h-16">
        {primaryNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.href;
          return (
            <Link key={item.href} href={item.href}>
              <button
                className={`flex flex-col items-center justify-center gap-0.5 h-16 min-w-[60px] px-1 transition-all ${
                  isActive
                    ? "text-primary"
                    : "text-muted-foreground"
                }`}
                data-testid={item.testId}
              >
                <Icon className={`${isActive ? "w-6 h-6" : "w-5 h-5"}`} />
                <span className={`text-[10px] font-semibold leading-tight text-center ${isActive ? "text-primary" : ""}`}>
                  {item.label}
                </span>
              </button>
            </Link>
          );
        })}
        
        {/* More Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className={`flex flex-col items-center justify-center gap-0.5 h-16 min-w-[60px] px-1 transition-all ${
                isSecondaryActive
                  ? "text-primary"
                  : "text-muted-foreground"
              }`}
              data-testid="nav-more"
            >
              <MoreHorizontal className={`${isSecondaryActive ? "w-6 h-6" : "w-5 h-5"}`} />
              <span className={`text-[10px] font-semibold leading-tight ${isSecondaryActive ? "text-primary" : ""}`}>
                More
              </span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="mb-2">
            {secondaryNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = location === item.href;
              return (
                <Link key={item.href} href={item.href}>
                  <DropdownMenuItem
                    className={`flex items-center gap-3 cursor-pointer ${
                      isActive ? "bg-primary/10 text-primary" : ""
                    }`}
                    data-testid={item.testId}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="font-medium">{item.label}</span>
                  </DropdownMenuItem>
                </Link>
              );
            })}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="flex items-center gap-3 cursor-pointer text-destructive focus:text-destructive"
              onClick={() => logoutMutation.mutate()}
              data-testid="nav-logout"
            >
              <LogOut className="w-5 h-5" />
              <span className="font-medium">{t("nav.logout")}</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </nav>
  );
}
