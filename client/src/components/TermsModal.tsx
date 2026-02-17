import React from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ShieldAlert } from "lucide-react";

export function TermsModal() {
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    const accepted = localStorage.getItem("security-analyzer-terms-accepted");
    if (!accepted) {
      setOpen(true);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem("security-analyzer-terms-accepted", "true");
    setOpen(false);
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogContent className="max-w-md rounded-2xl border-border/70 bg-card/95 backdrop-blur-md shadow-premium">
        <AlertDialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-xl bg-primary/10">
              <ShieldAlert className="h-6 w-6 text-primary" />
            </div>
            <AlertDialogTitle className="text-xl font-bold tracking-tight">
              Security Notice & Consent
            </AlertDialogTitle>
          </div>
          <AlertDialogDescription className="text-sm leading-relaxed text-muted-foreground space-y-4">
            <p>
              By using this tool, you acknowledge and agree to the following terms:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Authorization:</strong> You must only scan websites that you own or have explicit, documented permission to test.
              </li>
              <li>
                <strong>Responsibility:</strong> You assume full responsibility for any consequences arising from the use of this analyzer.
              </li>
              <li>
                <strong>Nature of Tool:</strong> While mostly passive, this tool initiates network requests that may be logged by target systems.
              </li>
            </ul>
            <p className="font-medium text-foreground italic">
              "I understand that unauthorized scanning may be illegal and I use this tool at my own risk."
            </p>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="mt-6">
          <AlertDialogAction
            onClick={handleAccept}
            className="w-full h-11 rounded-xl bg-primary font-semibold text-primary-foreground shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25 transition-all duration-200"
            data-testid="button-accept-terms"
          >
            I Agree & Accept Responsibility
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
