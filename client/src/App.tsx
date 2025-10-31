import { Switch, Route, Redirect, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { I18nProvider } from "@/lib/i18n";
import { BottomNav } from "@/components/BottomNav";
import { DesktopNav } from "@/components/DesktopNav";
import { LanguageToggle } from "@/components/LanguageToggle";
import { CashDrawerStatus } from "@/components/CashDrawerStatus";
import { Button } from "@/components/ui/button";
import { LogOut, Menu } from "lucide-react";
import Landing from "@/pages/Landing";
import Login from "@/pages/Login";
import Dashboard from "@/pages/Dashboard";
import BuyerStation from "@/pages/BuyerStation";
import CashierTerminal from "@/pages/CashierTerminal";
import CashDrawer from "@/pages/CashDrawer";
import TimeCard from "@/pages/TimeCard";
import MaterialsCatalog from "@/pages/MaterialsCatalog";
import Reports from "@/pages/Reports";
import AuditPrep from "@/pages/AuditPrep";
import Billing from "@/pages/Billing";
import OwnerConsole from "@/pages/OwnerConsole";
import NotFound from "@/pages/not-found";

function AuthenticatedLayout({ children }: { children: React.ReactNode }) {
  const [, setLocation] = useLocation();

  const handleLogout = () => {
    localStorage.removeItem("user");
    setLocation("/login");
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-card border-b-2 border-primary">
        <div className="flex items-center justify-between px-3 py-2 md:p-4">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 md:w-12 md:h-12 rounded-lg flex items-center justify-center">
              <img 
                src="/logo-buzz.png" 
                alt="BUZZ"
                className="w-10 h-10 md:w-12 md:h-12 object-contain transform -rotate-6"
              />
            </div>
            <div>
              <h1 className="text-sm md:text-xl font-black font-display text-primary leading-tight">
                BottleBill.app
              </h1>
              <p className="text-[9px] md:text-xs text-foreground leading-tight">with BUZZ AI</p>
            </div>
          </div>
          <div className="flex items-center gap-1 md:gap-3">
            <CashDrawerStatus />
            <LanguageToggle />
            <Button
              variant="ghost"
              size="icon"
              onClick={handleLogout}
              className="hidden md:flex"
              data-testid="button-logout"
            >
              <LogOut className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </header>

      {/* Desktop Layout with Sidebar */}
      <div className="flex flex-1 overflow-hidden">
        {/* Desktop Sidebar Navigation */}
        <DesktopNav />

        {/* Main Content */}
        <main className="flex-1 overflow-auto pb-20 md:pb-6">
          {children}
        </main>
      </div>

      {/* Bottom Navigation (Mobile) */}
      <BottomNav />
    </div>
  );
}

function PrivateRoute({ component: Component, path }: { component: React.ComponentType; path: string }) {
  const isAuthenticated = !!localStorage.getItem("user");

  if (!isAuthenticated) {
    return <Redirect to="/login" />;
  }

  return (
    <Route path={path}>
      <AuthenticatedLayout>
        <Component />
      </AuthenticatedLayout>
    </Route>
  );
}

function Router() {
  const isAuthenticated = !!localStorage.getItem("user");

  return (
    <Switch>
      {/* Public Landing Page */}
      <Route path="/">
        {isAuthenticated ? <Redirect to="/dashboard" /> : <Landing />}
      </Route>

      {/* Public Login */}
      <Route path="/login" component={Login} />
      
      {/* Private App Routes */}
      <PrivateRoute path="/dashboard" component={Dashboard} />
      <PrivateRoute path="/buyer" component={BuyerStation} />
      <PrivateRoute path="/cashier" component={CashierTerminal} />
      <PrivateRoute path="/cash-drawer" component={CashDrawer} />
      <PrivateRoute path="/time-card" component={TimeCard} />
      <PrivateRoute path="/materials" component={MaterialsCatalog} />
      <PrivateRoute path="/reports" component={Reports} />
      <PrivateRoute path="/audit" component={AuditPrep} />
      <PrivateRoute path="/billing" component={Billing} />
      <PrivateRoute path="/owner-console" component={OwnerConsole} />
      
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </I18nProvider>
    </QueryClientProvider>
  );
}

export default App;
