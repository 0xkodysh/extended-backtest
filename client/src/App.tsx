import { Routes, Route, Navigate } from "react-router-dom";
import { Navigation } from "@/shared/ui";
import { Toaster } from "@/shared/ui/sonner";
import { ErrorBoundary, ScrollToTop } from "@/shared/components";
import { HomePage } from "./pages";
import { BacktestPage } from "./pages/BacktestPage";
import { OptimizationPage } from "./pages/OptimizationPage";
import { DataSyncPage } from "./pages/DataSyncPage";
import { ProfilePage } from "./pages/ProfilePage";

function App() {
  return (
    <ErrorBoundary>
      <ScrollToTop />
      <div className="min-h-screen bg-background">
        <Navigation />
        <main>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/backtest" element={<BacktestPage />} />
            <Route path="/optimization" element={<OptimizationPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            {/* Hidden data sync page - accessible directly but not in navigation */}
            <Route path="/data" element={<DataSyncPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <Toaster />
      </div>
    </ErrorBoundary>
  );
}

export default App;
