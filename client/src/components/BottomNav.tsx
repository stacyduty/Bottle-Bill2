import { Link, useLocation } from "wouter";
import { Home, Scale, DollarSign, Package, FileText } from "lucide-react";
import { useTranslation } from "@/lib/i18n";

export function BottomNav() {
  const [location] = useLocation();
  const { t } = useTranslation();

  const navItems = [
    { icon: Home, label: t("nav.dashboard"), href: "/dashboard", testId: "nav-dashboard" },
    { icon: Scale, label: t("nav.buyer"), href: "/buyer", testId: "nav-buyer" },
    { icon: DollarSign, label: t("nav.cashier"), href: "/cashier", testId: "nav-cashier" },
    { icon: Package, label: t("nav.materials"), href: "/materials", testId: "nav-materials" },
    { icon: FileText, label: t("nav.reports"), href: "/reports", testId: "nav-reports" },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card border-t-2 border-card-border md:hidden z-50">
      <div className="flex justify-around items-center h-16">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.href;
          return (
            <Link key={item.href} href={item.href}>
              <button
                className={`flex flex-col items-center justify-center gap-1 px-3 py-2 transition-colors ${
                  isActive
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                data-testid={item.testId}
              >
                <Icon className="w-6 h-6" />
                <span className="text-xs font-semibold">{item.label}</span>
              </button>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
