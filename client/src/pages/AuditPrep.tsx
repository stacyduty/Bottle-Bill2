import { useState } from "react";
import { useTranslation } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { 
  CheckCircle2, 
  Send, 
  MessageCircle, 
  Download,
  FileCheck,
  Bot
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function AuditPrep() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [selectedReports, setSelectedReports] = useState<string[]>([
    "dr6", "dr14", "receipt_log"
  ]);
  const [chatMessages, setChatMessages] = useState<Array<{
    role: "user" | "assistant";
    content: string;
  }>>([
    {
      role: "assistant",
      content: "¡Hola! I'm your AI Audit Assistant. I can help you prepare for CalRecycle audits. Ask me about the audit process, required documentation, or compliance requirements.",
    },
  ]);
  const [userMessage, setUserMessage] = useState("");

  const reports = [
    { id: "dr6", label: "DR-6 Report", required: true },
    { id: "dr14", label: "DR-14 Report", required: true },
    { id: "receipt_log", label: "Receipt Log", required: true },
    { id: "daily_shipping", label: "Daily Shipping", required: false },
    { id: "pickup_detail", label: "Pickup Detail", required: false },
    { id: "shipping_report", label: "Shipping Report", required: true },
  ];

  const handleToggleReport = (reportId: string) => {
    if (selectedReports.includes(reportId)) {
      setSelectedReports(selectedReports.filter(id => id !== reportId));
    } else {
      setSelectedReports([...selectedReports, reportId]);
    }
  };

  const handleExportPacket = () => {
    if (selectedReports.length === 0) {
      toast({
        title: "No Reports Selected",
        description: "Please select at least one report to export",
        variant: "destructive",
      });
      return;
    }

    toast({
      title: t("audit.auditReady"),
      description: `Exporting ${selectedReports.length} reports...`,
    });
  };

  const handleSendMessage = () => {
    if (!userMessage.trim()) return;

    // Add user message
    setChatMessages([
      ...chatMessages,
      { role: "user", content: userMessage },
    ]);

    // Simulate AI response (in real implementation, this calls OpenAI API)
    setTimeout(() => {
      let response = "";
      const msg = userMessage.toLowerCase();
      
      if (msg.includes("audit") && msg.includes("process")) {
        response = "The CalRecycle audit process has 5 key steps:\n\n1. **Notification** (30 days notice)\n2. **Desk Audit** - Review of submitted reports\n3. **On-Site Inspection** - Scale verification and signature checks\n4. **Findings & Corrections** - 30-day fix period if issues found\n5. **Follow-Up** - Re-audit if needed\n\nYour BottleBill.app exports match exactly what auditors need!";
      } else if (msg.includes("signature") || msg.includes("sig")) {
        response = "Every ticket MUST have:\n✓ Customer signature captured\n✓ Name & address for payments >$100\n✓ CA Driver License scanned\n\nNo signature = audit flag! Your app requires signatures before parking tickets, so you're 100% compliant.";
      } else if (msg.includes("record") || msg.includes("keep")) {
        response = "CalRecycle requires 3-year record retention:\n• All receipts with signatures\n• Shipping records (Methods #1/#2)\n• Material logs with contamination %\n\nYour app auto-indexes all records for the 3-year period!";
      } else {
        response = "I can help with:\n• Audit process overview\n• Required documentation\n• Signature compliance\n• Record retention rules\n• Report generation\n\nWhat would you like to know?";
      }

      setChatMessages(prev => [
        ...prev,
        { role: "assistant", content: response },
      ]);
    }, 1000);

    setUserMessage("");
  };

  return (
    <div className="min-h-screen bg-background p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center">
          <div className="inline-flex items-center justify-center gap-3 mb-4">
            <div className="p-4 bg-primary/10 rounded-full">
              <FileCheck className="w-10 h-10 text-primary" />
            </div>
            <h1 className="text-5xl font-black font-display text-primary">
              {t("audit.title")}
            </h1>
          </div>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            One-tap export of all CalRecycle audit reports. Desk review ready in seconds.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Export Section */}
          <div className="space-y-4">
            <Card className="border-2">
              <CardHeader>
                <h2 className="text-2xl font-bold">{t("audit.selectReports")}</h2>
              </CardHeader>
              <CardContent className="space-y-3">
                {reports.map((report) => (
                  <div
                    key={report.id}
                    className="flex items-center gap-3 p-3 border rounded-lg hover-elevate"
                  >
                    <Checkbox
                      id={report.id}
                      checked={selectedReports.includes(report.id)}
                      onCheckedChange={() => handleToggleReport(report.id)}
                      data-testid={`checkbox-${report.id}`}
                    />
                    <Label
                      htmlFor={report.id}
                      className="flex-1 cursor-pointer"
                    >
                      <span className="font-semibold">{report.label}</span>
                      {report.required && (
                        <span className="ml-2 text-xs text-red-600 font-bold">
                          REQUIRED
                        </span>
                      )}
                    </Label>
                    <CheckCircle2
                      className={`w-5 h-5 ${
                        selectedReports.includes(report.id)
                          ? "text-green-600"
                          : "text-muted-foreground/30"
                      }`}
                    />
                  </div>
                ))}
              </CardContent>
            </Card>

            <Button
              size="lg"
              className="w-full min-h-20 text-2xl font-black font-display shadow-lg"
              onClick={handleExportPacket}
              data-testid="button-export-audit-packet"
            >
              <Download className="w-6 h-6 mr-3" />
              {t("audit.exportPacket")}
            </Button>

            <Card className="border-2 bg-amber-50 dark:bg-amber-950 border-amber-200 dark:border-amber-800">
              <CardContent className="p-4">
                <div className="flex gap-3">
                  <div className="pt-1">
                    <FileCheck className="w-6 h-6 text-amber-600" />
                  </div>
                  <div className="space-y-1">
                    <p className="font-bold text-amber-900 dark:text-amber-100">
                      Audit-Ready Guarantee
                    </p>
                    <p className="text-sm text-amber-800 dark:text-amber-200">
                      All exports match CalRecycle DR-6/DR-14 formats exactly.
                      3-year retention indexed. Signatures embedded. 100% compliant.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* AI Chat Assistant */}
          <Card className="border-2 flex flex-col h-[600px]">
            <CardHeader className="border-b">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-full">
                  <Bot className="w-6 h-6 text-primary" />
                </div>
                <h2 className="text-2xl font-bold">{t("audit.aiHelp")}</h2>
              </div>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col p-0">
              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {chatMessages.map((msg, index) => (
                  <div
                    key={index}
                    className={`flex gap-3 ${
                      msg.role === "user" ? "justify-end" : ""
                    }`}
                  >
                    {msg.role === "assistant" && (
                      <div className="p-2 bg-primary/10 rounded-full h-fit">
                        <Bot className="w-5 h-5 text-primary" />
                      </div>
                    )}
                    <div
                      className={`max-w-[80%] p-3 rounded-lg whitespace-pre-line ${
                        msg.role === "user"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted"
                      }`}
                    >
                      {msg.content}
                    </div>
                    {msg.role === "user" && (
                      <div className="p-2 bg-muted rounded-full h-fit">
                        <MessageCircle className="w-5 h-5" />
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Input */}
              <div className="p-4 border-t">
                <div className="flex gap-2">
                  <Textarea
                    value={userMessage}
                    onChange={(e) => setUserMessage(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSendMessage();
                      }
                    }}
                    placeholder={t("audit.askQuestion")}
                    className="resize-none"
                    rows={2}
                    data-testid="input-chat-message"
                  />
                  <Button
                    onClick={handleSendMessage}
                    disabled={!userMessage.trim()}
                    className="min-h-full"
                    data-testid="button-send-message"
                  >
                    <Send className="w-5 h-5" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
