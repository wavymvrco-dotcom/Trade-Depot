import { Switch, Route, useLocation } from "wouter";
import { Suspense, lazy, useEffect, useState } from "react";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import NotFound from "@/pages/not-found";
import Auth from "@/pages/Auth";

const Dashboard     = lazy(() => import("@/pages/Dashboard"));
const Onboarding    = lazy(() => import("@/pages/Onboarding"));
const Analysis      = lazy(() => import("@/pages/Analysis"));
const News          = lazy(() => import("@/pages/News"));
const AIAdvisor     = lazy(() => import("@/pages/AIAdvisor"));
const Settings      = lazy(() => import("@/pages/Settings"));
const Strategy      = lazy(() => import("@/pages/Strategy"));
const Analytics     = lazy(() => import("@/pages/Analytics"));
const Calendar      = lazy(() => import("@/pages/Calendar"));
const Alerts        = lazy(() => import("@/pages/Alerts"));
const Learn         = lazy(() => import("@/pages/Learn"));
const Journal       = lazy(() => import("@/pages/Journal"));
const Marketplace   = lazy(() => import("@/pages/Marketplace"));
const PublicProfile = lazy(() => import("@/pages/PublicProfile"));
const AppHealth     = lazy(() => import("@/pages/AppHealth"));
const Admin         = lazy(() => import("@/pages/Admin"));

const Loader = () => (
  <div className="w-full h-screen bg-background flex items-center justify-center">
    <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
  </div>
);

function Router() {
  const [location, setLocation] = useLocation();
  const { user, loading } = useAuth();
  const [onboardingChecked, setOnboardingChecked] = useState(false);
  const [onboardingDone, setOnboardingDone] = useState(false);

  useEffect(() => {
    if (loading || !user) { setOnboardingChecked(false); return; }
    // Fast-path: if localStorage already says done, trust it immediately
    // and confirm with server in background
    const localDone = localStorage.getItem("tradeai_onboarded") === "true";
    if (localDone) {
      setOnboardingDone(true);
      setOnboardingChecked(true);
      return;
    }
    fetch("/api/settings/onboarding-status", { credentials: "include" })
      .then(r => r.json())
      .then(d => {
        setOnboardingDone(d.completed === true);
        setOnboardingChecked(true);
      })
      .catch(() => {
        setOnboardingDone(false);
        setOnboardingChecked(true);
      });
  }, [user, loading]);

  useEffect(() => {
    if (loading || !user || !onboardingChecked) return;
    if (!onboardingDone && location !== "/onboarding") {
      setLocation("/onboarding");
    } else if (onboardingDone && location === "/onboarding") {
      setLocation("/");
    } else if (location === "/auth") {
      setLocation(onboardingDone ? "/" : "/onboarding");
    }
  }, [user, loading, onboardingChecked, onboardingDone, location]);

  if (loading || (user && !onboardingChecked)) return <Loader />;
  if (!user) return <Auth />;

  return (
    <Switch>
      <Route path="/onboarding"><Suspense fallback={<Loader />}><Onboarding onComplete={() => { setOnboardingDone(true); queryClient.invalidateQueries(); }} /></Suspense></Route>
      <Route path="/"><Suspense fallback={<Loader />}><Dashboard /></Suspense></Route>
      <Route path="/analysis"><Suspense fallback={<Loader />}><Analysis /></Suspense></Route>
      <Route path="/news"><Suspense fallback={<Loader />}><News /></Suspense></Route>
      <Route path="/strategy"><Suspense fallback={<Loader />}><Strategy /></Suspense></Route>
      <Route path="/analytics"><Suspense fallback={<Loader />}><Analytics /></Suspense></Route>
      <Route path="/calendar"><Suspense fallback={<Loader />}><Calendar /></Suspense></Route>
      <Route path="/alerts"><Suspense fallback={<Loader />}><Alerts /></Suspense></Route>
      <Route path="/learn"><Suspense fallback={<Loader />}><Learn /></Suspense></Route>
      <Route path="/journal"><Suspense fallback={<Loader />}><Journal /></Suspense></Route>
      <Route path="/ai"><Suspense fallback={<Loader />}><AIAdvisor /></Suspense></Route>
      <Route path="/settings"><Suspense fallback={<Loader />}><Settings /></Suspense></Route>
      <Route path="/marketplace"><Suspense fallback={<Loader />}><Marketplace /></Suspense></Route>
      <Route path="/profile/:username"><Suspense fallback={<Loader />}><PublicProfile /></Suspense></Route>
      <Route path="/health"><Suspense fallback={<Loader />}><AppHealth /></Suspense></Route>
      <Route path="/admin"><Suspense fallback={<Loader />}><Admin /></Suspense></Route>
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
          <ErrorBoundary fallbackLabel="Application error — please refresh">
            <Router />
          </ErrorBoundary>
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
