import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, PlayCircle, StopCircle, Coffee, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "@/lib/i18n";
import { format, differenceInMinutes } from "date-fns";

export default function TimeCard() {
  const { t } = useTranslation();
  const { toast } = useToast();

  const { data: activeTimeCard, isLoading } = useQuery<any>({
    queryKey: ["/api/timecards/active"],
    refetchInterval: 5000,
  });

  const clockInMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/timecards/clock-in"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/timecards/active"] });
      toast({ description: t("timeCard.clockedIn") });
    },
    onError: (error: any) => {
      toast({ variant: "destructive", description: error.message || t("timeCard.error") });
    },
  });

  const clockOutMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/timecards/clock-out"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/timecards/active"] });
      toast({ description: t("timeCard.clockedOut") });
    },
    onError: (error: any) => {
      toast({ variant: "destructive", description: error.message || t("timeCard.error") });
    },
  });

  const breakStartMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/timecards/break-start"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/timecards/active"] });
      toast({ description: t("timeCard.breakStarted") });
    },
    onError: (error: any) => {
      toast({ variant: "destructive", description: error.message || t("timeCard.error") });
    },
  });

  const breakEndMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/timecards/break-end"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/timecards/active"] });
      toast({ description: t("timeCard.breakEnded") });
    },
    onError: (error: any) => {
      toast({ variant: "destructive", description: error.message || t("timeCard.error") });
    },
  });

  const getElapsedTime = () => {
    if (!activeTimeCard?.clockIn) return "0:00";
    const minutes = differenceInMinutes(new Date(), new Date(activeTimeCard.clockIn));
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}:${mins.toString().padStart(2, "0")}`;
  };

  const needsBreak = () => {
    if (!activeTimeCard?.clockIn || activeTimeCard.breakTaken) return false;
    const minutes = differenceInMinutes(new Date(), new Date(activeTimeCard.clockIn));
    return minutes >= 300; // 5 hours - violation
  };

  const breakWarning = () => {
    if (!activeTimeCard?.clockIn || activeTimeCard.breakTaken) return false;
    const minutes = differenceInMinutes(new Date(), new Date(activeTimeCard.clockIn));
    return minutes >= 270 && minutes < 300; // 4.5-5 hours - warning
  };

  const getStatusBadge = () => {
    if (!activeTimeCard) {
      return <Badge variant="secondary" data-testid="badge-status">{t("timeCard.notClockedIn")}</Badge>;
    }
    if (activeTimeCard.status === "on_break") {
      return <Badge variant="default" data-testid="badge-status">{t("timeCard.onBreak")}</Badge>;
    }
    return <Badge variant="default" data-testid="badge-status">{t("timeCard.clockedIn")}</Badge>;
  };

  if (isLoading) {
    return (
      <div className="container max-w-2xl mx-auto p-4 space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>{t("timeCard.title")}</CardTitle>
          </CardHeader>
          <CardContent>
            <p>{t("common.loading")}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container max-w-2xl mx-auto p-4 space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="w-5 h-5" />
            {t("timeCard.title")}
          </CardTitle>
          <CardDescription>{t("timeCard.description")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">{t("timeCard.status")}</p>
              {getStatusBadge()}
            </div>
            {activeTimeCard && (
              <div className="text-right">
                <p className="text-sm text-muted-foreground">{t("timeCard.elapsed")}</p>
                <p className="text-2xl font-mono font-bold" data-testid="text-elapsed">{getElapsedTime()}</p>
              </div>
            )}
          </div>

          {breakWarning() && (
            <Card className="border-amber-500">
              <CardContent className="pt-4 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-500 mt-0.5" />
                <div>
                  <p className="font-semibold text-amber-500">Break Recommended</p>
                  <p className="text-sm text-muted-foreground">You've worked 4.5+ hours. A 30-minute break is recommended soon.</p>
                </div>
              </CardContent>
            </Card>
          )}
          
          {needsBreak() && (
            <Card className="border-red-500">
              <CardContent className="pt-4 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-red-500 mt-0.5" />
                <div>
                  <p className="font-semibold text-red-500">{t("timeCard.breakRequired")}</p>
                  <p className="text-sm text-muted-foreground">{t("timeCard.breakRequiredDesc")}</p>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="grid grid-cols-2 gap-3">
            {!activeTimeCard ? (
              <Button
                onClick={() => clockInMutation.mutate()}
                disabled={clockInMutation.isPending}
                className="col-span-2"
                size="lg"
                data-testid="button-clock-in"
              >
                <PlayCircle className="w-4 h-4 mr-2" />
                {t("timeCard.clockIn")}
              </Button>
            ) : (
              <>
                {activeTimeCard.status === "on_break" ? (
                  <>
                    <Button
                      onClick={() => breakEndMutation.mutate()}
                      disabled={breakEndMutation.isPending}
                      variant="default"
                      className="col-span-2"
                      size="lg"
                      data-testid="button-break-end"
                    >
                      <PlayCircle className="w-4 h-4 mr-2" />
                      {t("timeCard.endBreak")}
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      onClick={() => breakStartMutation.mutate()}
                      disabled={breakStartMutation.isPending}
                      variant="outline"
                      size="lg"
                      data-testid="button-break-start"
                    >
                      <Coffee className="w-4 h-4 mr-2" />
                      {t("timeCard.startBreak")}
                    </Button>
                    <Button
                      onClick={() => clockOutMutation.mutate()}
                      disabled={clockOutMutation.isPending}
                      variant="default"
                      size="lg"
                      data-testid="button-clock-out"
                    >
                      <StopCircle className="w-4 h-4 mr-2" />
                      {t("timeCard.clockOut")}
                    </Button>
                  </>
                )}
              </>
            )}
          </div>

          {activeTimeCard?.clockIn && (
            <div className="pt-4 border-t space-y-2">
              <p className="text-sm font-semibold">{t("timeCard.currentSession")}</p>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <p className="text-muted-foreground">{t("timeCard.clockedInAt")}</p>
                  <p className="font-mono" data-testid="text-clock-in">{format(new Date(activeTimeCard.clockIn), "h:mm a")}</p>
                </div>
                {activeTimeCard.breakDuration && activeTimeCard.breakDuration > 0 && (
                  <div>
                    <p className="text-muted-foreground">{t("timeCard.breakDuration")}</p>
                    <p className="font-mono" data-testid="text-break-duration">{activeTimeCard.breakDuration} min</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
