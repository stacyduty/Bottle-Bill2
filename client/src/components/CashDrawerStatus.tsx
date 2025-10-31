import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { DollarSign, Lock } from "lucide-react";
import { Link } from "wouter";
import { useTranslation } from "@/lib/i18n";

export function CashDrawerStatus() {
  const { t } = useTranslation();
  
  const { data: drawerStatus, isLoading } = useQuery({
    queryKey: ["/api/cash-drawer/status"],
    refetchInterval: 5000, // Refresh every 5 seconds
  });

  if (isLoading) {
    return null;
  }

  const isOpen = (drawerStatus as any)?.status === "open";
  const balance = (drawerStatus as any)?.expectedCash || "0.00";

  return (
    <Link href="/cash-drawer">
      <Badge
        variant={isOpen ? "default" : "secondary"}
        className="gap-1.5 cursor-pointer hover-elevate active-elevate-2"
        data-testid="badge-drawer-status"
      >
        {isOpen ? (
          <>
            <DollarSign className="w-3.5 h-3.5" />
            <span className="font-mono text-xs">${balance}</span>
          </>
        ) : (
          <>
            <Lock className="w-3.5 h-3.5" />
            <span className="text-xs">{t("drawer.closed")}</span>
          </>
        )}
      </Badge>
    </Link>
  );
}
