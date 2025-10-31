import { Button } from "@/components/ui/button";
import { useTranslation } from "@/lib/i18n";

export function LanguageToggle() {
  const { language, setLanguage } = useTranslation();

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() => setLanguage(language === "en" ? "es" : "en")}
      className="font-semibold min-h-10"
      data-testid="button-language-toggle"
    >
      {language === "en" ? "ES" : "EN"}
    </Button>
  );
}
