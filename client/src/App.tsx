import { Switch, Route } from "wouter";
import { Suspense, lazy } from "react";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/Dashboard";

const Analysis = lazy(() => import("@/pages/Analysis"));
const News = lazy(() => import("@/pages/News"));
const AIAdvisor = lazy(() => import("@/pages/AIAdvisor"));
const Settings = lazy(() => import("@/pages/Settings"));

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/analysis">
        <Suspense fallback={<div className="w-full h-full bg-background" />}>
          <Analysis />
        </Suspense>
      </Route>
      <Route path="/news">
        <Suspense fallback={<div className="w-full h-full bg-background" />}>
          <News />
        </Suspense>
      </Route>
      <Route path="/ai">
        <Suspense fallback={<div className="w-full h-full bg-background" />}>
          <AIAdvisor />
        </Suspense>
      </Route>
      <Route path="/settings">
        <Suspense fallback={<div className="w-full h-full bg-background" />}>
          <Settings />
        </Suspense>
      </Route>
      {/* Fallback to 404 */}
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
