import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import NewScan from "@/pages/NewScan";
import ScansHistory from "@/pages/ScansHistory";
import ScanReport from "@/pages/ScanReport";

function Router() {
  return (
    <Switch>
      <Route path="/" component={NewScan} />
      <Route path="/scans" component={ScansHistory} />
      <Route path="/scans/:id" component={ScanReport} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
