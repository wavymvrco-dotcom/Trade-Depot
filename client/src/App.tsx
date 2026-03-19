import { Switch, Route, useLocation } from "wouter";
import { Suspense, lazy, useEffect } from "react";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import NotFound from "@/pages/not-found";
import Auth from "@/pages/Auth";

const Dashboard  = lazy(() => import("@/pages/Dashboard"));
const Onboarding = lazy(() => import("@/pages/Onboarding"));
const Analysis   = lazy(() => import("@/pages/Analysis"));
const News       = lazy(() => import("@/pages/News"));
const AIAdvisor  = lazy(() => import("@/pages/AIAdvisor"));
const Settings   = lazy(() => import("@/pages/Settings"));
const Strategy   = lazy(() => import("@/pages/Strategy"));
const Analytics  = lazy(() => import("@/pages/Analytics"));
const Calendar   = lazy(() => import("@/pages/Calendar"));
const Alerts     = lazy(() => import("@/pages/Alerts"));

const Loader = () => (
  <div className="w-full h-screen bg-background flex items-center justify-center">
    <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
  </div>
);

function Router() {
  const [location, setLocation] = useLocation();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      if (location !== "/auth") setLocation("/auth");
      return;
    }
    if (location === "/auth") {
      const onboarded = localStorage.getItem("tradeai_onboarded");
      setLocation(onboarded ? "/" : "/onboarding");
    }
  }, [user, loading, location]);

  if (loading) return <Loader />;
  if (!user) return <Auth />;

  return (
    <Switch>
      <Route path="/onboarding"><Suspense fallback={<Loader />}><Onboarding /></Suspense></Route>
      <Route path="/"><Suspense fallback={<Loader />}><Dashboard /></Suspense></Route>
      <Route path="/analysis"><Suspense fallback={<Loader />}><Analysis /></Suspense></Route>
      <Route path="/news"><Suspense fallback={<Loader />}><News /></Suspense></Route>
      <Route path="/strategy"><Suspense fallback={<Loader />}><Strategy /></Suspense></Route>
      <Route path="/analytics"><Suspense fallback={<Loader />}><Analytics /></Suspense></Route>
      <Route path="/calendar"><Suspense fallback={<Loader />}><Calendar /></Suspense></Route>
      <Route path="/alerts"><Suspense fallback={<Loader />}><Alerts /></Suspense></Route>
      <Route path="/ai"><Suspense fallback={<Loader />}><AIAdvisor /></Suspense></Route>
      <Route path="/settings"><Suspense fallback={<Loader />}><Settings /></Suspense></Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
