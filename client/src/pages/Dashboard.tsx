import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "@/lib/i18n";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  DollarSign, 
  FileText, 
  CheckCircle2, 
  Clock, 
  TrendingUp,
  Scale,
  Package,
  ClipboardList
} from "lucide-react";
import { Link } from "wouter";

export default function Dashboard() {
  const { t } = useTranslation();

  // Fetch real-time dashboard stats
  const { data: statsData, isLoading } = useQuery({
    queryKey: ["/api/dashboard/stats"],
    refetchInterval: 10000, // Auto-refresh every 10 seconds
  });

  const stats = [
    {
      title: t("dashboard.todayTotal"),
      value: isLoading ? "..." : `$${statsData?.todayTotal || "0.00"}`,
      icon: DollarSign,
      color: "text-green-600",
      bgColor: "bg-green-50 dark:bg-green-950",
    },
    {
      title: t("dashboard.ticketsToday"),
      value: isLoading ? "..." : String(statsData?.ticketsToday || 0),
      icon: FileText,
      color: "text-blue-600",
      bgColor: "bg-blue-50 dark:bg-blue-950",
    },
    {
      title: t("dashboard.parkedTickets"),
      value: isLoading ? "..." : String(statsData?.parkedTickets || 0),
      icon: Clock,
      color: "text-amber-600",
      bgColor: "bg-amber-50 dark:bg-amber-950",
    },
    {
      title: t("dashboard.completedTickets"),
      value: isLoading ? "..." : String(statsData?.completedTickets || 0),
      icon: CheckCircle2,
      color: "text-emerald-600",
      bgColor: "bg-emerald-50 dark:bg-emerald-950",
    },
  ];

  const quickActions = [
    { icon: Scale, label: t("nav.buyer"), href: "/buyer", testId: "link-buyer" },
    { icon: DollarSign, label: t("nav.cashier"), href: "/cashier", testId: "link-cashier" },
    { icon: Package, label: t("nav.materials"), href: "/materials", testId: "link-materials" },
    { icon: ClipboardList, label: t("nav.reports"), href: "/reports", testId: "link-reports" },
  ];

  const recentActivity = [
    { 
      action: "Ticket #189157 completed", 
      amount: "$45.32", 
      time: "2 min ago",
      type: "completed"
    },
    { 
      action: "Ticket #189156 parked", 
      amount: "$67.89", 
      time: "15 min ago",
      type: "parked"
    },
    { 
      action: "Material ALUM rate updated", 
      amount: "$1.69/lb", 
      time: "1 hour ago",
      type: "update"
    },
    { 
      action: "Ticket #189154 completed", 
      amount: "$23.45", 
      time: "2 hours ago",
      type: "completed"
    },
  ];

  return (
    <div className="min-h-screen bg-background p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center md:text-left">
          <h1 className="text-4xl md:text-5xl font-black font-display text-primary mb-2">
            {t("dashboard.title")}
          </h1>
          <p className="text-muted-foreground">
            {new Date().toLocaleDateString("en-US", {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <Card key={index} className="border-2 hover-elevate">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-3">
                    <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                      <Icon className={`w-6 h-6 ${stat.color}`} />
                    </div>
                    <TrendingUp className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <p className="text-sm text-muted-foreground font-medium mb-1">
                    {stat.title}
                  </p>
                  <p className="text-3xl font-black font-display">
                    {stat.value}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Quick Actions */}
          <Card className="border-2 lg:col-span-1">
            <CardHeader>
              <h2 className="text-2xl font-bold">{t("dashboard.quickActions")}</h2>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3">
              {quickActions.map((action, index) => {
                const Icon = action.icon;
                return (
                  <Link key={index} href={action.href}>
                    <Button
                      variant="outline"
                      className="w-full h-24 flex flex-col gap-2 hover-elevate"
                      data-testid={action.testId}
                    >
                      <Icon className="w-8 h-8" />
                      <span className="text-sm font-semibold">{action.label}</span>
                    </Button>
                  </Link>
                );
              })}
            </CardContent>
          </Card>

          {/* Recent Activity */}
          <Card className="border-2 lg:col-span-2">
            <CardHeader>
              <h2 className="text-2xl font-bold">{t("dashboard.recentActivity")}</h2>
            </CardHeader>
            <CardContent className="space-y-3">
              {recentActivity.map((activity, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 border rounded-lg hover-elevate"
                >
                  <div className="flex-1">
                    <p className="font-semibold">{activity.action}</p>
                    <p className="text-sm text-muted-foreground">{activity.time}</p>
                  </div>
                  <div className="text-right">
                    <p className={`text-lg font-bold font-mono ${
                      activity.type === 'completed' 
                        ? 'text-green-600' 
                        : activity.type === 'parked'
                        ? 'text-amber-600'
                        : 'text-blue-600'
                    }`}>
                      {activity.amount}
                    </p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
