import { Link } from "wouter";
import { Check, DollarSign, FileText, Shield, Zap, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useEffect } from "react";

export default function Landing() {
  useEffect(() => {
    document.title = "BottleBill.app - CalRecycle-Compliant Recycling Center Management | BUZZ";
    
    const meta = document.createElement("meta");
    meta.name = "description";
    meta.content = "California beverage container recycling center management with offline mode. Works without internet for remote yards. CalRecycle compliance, ticket tracking, payment processing, and audit-ready reports. $50/month + usage-based billing.";
    document.head.appendChild(meta);

    const ogTitle = document.createElement("meta");
    ogTitle.setAttribute("property", "og:title");
    ogTitle.content = "BottleBill.app - Recycling Center Management with Offline Mode";
    document.head.appendChild(ogTitle);

    const ogDesc = document.createElement("meta");
    ogDesc.setAttribute("property", "og:description");
    ogDesc.content = "Mobile-first app for California beverage container recycling centers with full offline mode. Create tickets without internet, sync when connected. Audit-ready reporting and compliance tools.";
    document.head.appendChild(ogDesc);

    return () => {
      document.head.removeChild(meta);
      document.head.removeChild(ogTitle);
      document.head.removeChild(ogDesc);
    };
  }, []);

  return (
    <div className="min-h-screen bg-black">
      {/* Header */}
      <header className="border-b border-white/20">
        <div className="container max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img 
              src="/logo-buzz.png" 
              alt="BUZZ Logo" 
              className="h-10 w-10"
              data-testid="img-buzz-logo"
            />
            <h1 className="text-2xl font-bold text-yellow-400">BottleBill.app</h1>
          </div>
          <Link href="/login">
            <Button 
              variant="outline" 
              className="border-yellow-400 text-yellow-400 hover:bg-yellow-400/10"
              data-testid="button-sign-in"
            >
              Sign In
            </Button>
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 px-4">
        <div className="container max-w-4xl mx-auto text-center">
          <img 
            src="/logo-buzz.png" 
            alt="BUZZ Mascot" 
            className="h-32 w-32 mx-auto mb-8"
            data-testid="img-hero-buzz"
          />
          <h2 className="text-5xl md:text-6xl font-black text-white mb-6 font-['Poppins']">
            CalRecycle-Compliant
            <br />
            <span className="text-yellow-400">Recycling Center Management</span>
          </h2>
          <p className="text-xl text-white/80 mb-8 max-w-2xl mx-auto">
            Mobile-first app with offline mode designed for California beverage container recycling centers. 
            Track tickets, process payments, and generate audit-ready reports with ease.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/login">
              <Button 
                size="lg"
                className="bg-yellow-400 text-black hover:bg-yellow-500 min-h-14 text-lg font-bold px-8"
                data-testid="button-get-started"
              >
                Get Started - 7 Days Free
              </Button>
            </Link>
            <Button 
              size="lg"
              variant="outline"
              className="border-white text-white hover:bg-white/10 min-h-14 text-lg"
              onClick={() => document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' })}
              data-testid="button-view-pricing"
            >
              View Pricing
            </Button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 px-4 bg-white/5">
        <div className="container max-w-6xl mx-auto">
          <h3 className="text-3xl font-bold text-white text-center mb-12">
            Everything You Need for Compliance & Efficiency
          </h3>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Feature 1 */}
            <Card className="bg-black border-white/20">
              <CardContent className="p-6">
                <div className="h-12 w-12 rounded-lg bg-yellow-400/10 flex items-center justify-center mb-4">
                  <FileText className="h-6 w-6 text-yellow-400" />
                </div>
                <h4 className="text-xl font-semibold text-white mb-2">CalRecycle Reports</h4>
                <p className="text-white/70">
                  Generate DR-6, DR-14, and receipt logs automatically. Export audit-ready reports in seconds.
                </p>
              </CardContent>
            </Card>

            {/* Feature 2 */}
            <Card className="bg-black border-white/20">
              <CardContent className="p-6">
                <div className="h-12 w-12 rounded-lg bg-yellow-400/10 flex items-center justify-center mb-4">
                  <Zap className="h-6 w-6 text-yellow-400" />
                </div>
                <h4 className="text-xl font-semibold text-white mb-2">Fast Ticket Processing</h4>
                <p className="text-white/70">
                  Buyer → Cashier workflow with digital signatures, weight tracking, and container counts.
                </p>
              </CardContent>
            </Card>

            {/* Feature 3 */}
            <Card className="bg-black border-white/20">
              <CardContent className="p-6">
                <div className="h-12 w-12 rounded-lg bg-yellow-400/10 flex items-center justify-center mb-4">
                  <Shield className="h-6 w-6 text-yellow-400" />
                </div>
                <h4 className="text-xl font-semibold text-white mb-2">Audit Trail & Security</h4>
                <p className="text-white/70">
                  Immutable audit logs, manager-only void controls, and role-based access for your team.
                </p>
              </CardContent>
            </Card>

            {/* Feature 4 */}
            <Card className="bg-black border-white/20">
              <CardContent className="p-6">
                <div className="h-12 w-12 rounded-lg bg-yellow-400/10 flex items-center justify-center mb-4">
                  <TrendingUp className="h-6 w-6 text-yellow-400" />
                </div>
                <h4 className="text-xl font-semibold text-white mb-2">Real-Time Dashboard</h4>
                <p className="text-white/70">
                  Monitor today's totals, pending tickets, and completed transactions at a glance.
                </p>
              </CardContent>
            </Card>

            {/* Feature 5 */}
            <Card className="bg-black border-white/20">
              <CardContent className="p-6">
                <div className="h-12 w-12 rounded-lg bg-yellow-400/10 flex items-center justify-center mb-4">
                  <DollarSign className="h-6 w-6 text-yellow-400" />
                </div>
                <h4 className="text-xl font-semibold text-white mb-2">Payment Tracking</h4>
                <p className="text-white/70">
                  Process cash and check payments with automatic CRV calculations and material tracking.
                </p>
              </CardContent>
            </Card>

            {/* Feature 6 */}
            <Card className="bg-black border-white/20">
              <CardContent className="p-6">
                <div className="h-12 w-12 rounded-lg bg-yellow-400/10 flex items-center justify-center mb-4">
                  <Check className="h-6 w-6 text-yellow-400" />
                </div>
                <h4 className="text-xl font-semibold text-white mb-2">Works Offline - Even in Remote Yards</h4>
                <p className="text-white/70">
                  Full offline mode for locations without internet. Create tickets, process materials, and sync when connected. Installs on any device.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-16 px-4">
        <div className="container max-w-4xl mx-auto">
          <h3 className="text-3xl font-bold text-white text-center mb-4">
            Simple, Transparent Pricing
          </h3>
          <p className="text-white/70 text-center mb-12">
            Start with a 7-day free trial. No credit card required.
          </p>
          
          <Card className="bg-black border-yellow-400 border-2 max-w-2xl mx-auto">
            <CardContent className="p-8">
              <div className="text-center mb-6">
                <div className="text-5xl font-black text-yellow-400 mb-2">$50</div>
                <div className="text-white/70 text-lg">per month base fee</div>
              </div>
              
              <div className="space-y-4 mb-8">
                <div className="flex items-start gap-3">
                  <Check className="h-5 w-5 text-yellow-400 mt-1 flex-shrink-0" />
                  <span className="text-white">Includes 1,500 tickets per month</span>
                </div>
                <div className="flex items-start gap-3">
                  <Check className="h-5 w-5 text-yellow-400 mt-1 flex-shrink-0" />
                  <span className="text-white">$25 per additional 1,500 tickets (auto-charged)</span>
                </div>
                <div className="flex items-start gap-3">
                  <Check className="h-5 w-5 text-yellow-400 mt-1 flex-shrink-0" />
                  <span className="text-white">Usage resets monthly (tickets don't roll over)</span>
                </div>
                <div className="flex items-start gap-3">
                  <Check className="h-5 w-5 text-yellow-400 mt-1 flex-shrink-0" />
                  <span className="text-white">Unlimited users, materials, and reports</span>
                </div>
                <div className="flex items-start gap-3">
                  <Check className="h-5 w-5 text-yellow-400 mt-1 flex-shrink-0" />
                  <span className="text-white">AI-powered audit assistance included</span>
                </div>
                <div className="flex items-start gap-3">
                  <Check className="h-5 w-5 text-yellow-400 mt-1 flex-shrink-0" />
                  <span className="text-white">3-year audit trail & data retention</span>
                </div>
              </div>

              <Link href="/login">
                <Button 
                  className="w-full bg-yellow-400 text-black hover:bg-yellow-500 min-h-14 text-lg font-bold"
                  data-testid="button-start-trial"
                >
                  Start 7-Day Free Trial
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/20 py-8 px-4">
        <div className="container max-w-6xl mx-auto text-center text-white/60">
          <div className="flex items-center justify-center gap-2 mb-4">
            <img 
              src="/logo-buzz.png" 
              alt="BUZZ" 
              className="h-6 w-6"
            />
            <span className="text-yellow-400 font-semibold">BottleBill.app</span>
          </div>
          <p className="text-sm">
            CalRecycle-compliant recycling center management software for California beverage container redemption centers.
          </p>
          <p className="text-xs mt-4">
            © 2025 BottleBill.app. Compliant with 14 CCR §2530-§2550 and PRC §14573.5.
          </p>
        </div>
      </footer>
    </div>
  );
}
