import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { UserProvider, useUser } from "@/contexts/UserContext";
import { TimerProvider } from "@/contexts/TimerContext";
import { CartProvider } from "@/contexts/CartContext";

import HomePage from "./pages/HomePage";
import OnboardingPage from "./pages/OnboardingPage";
import TasksPage from "./pages/TasksPage";
import StudyRoomsPage from "./pages/StudyRoomsPage";
import FlashcardsPage from "./pages/FlashcardsPage";
import SettingsPage from "./pages/SettingsPage";
import StorePage from "./pages/StorePage";
import WhiteboardPage from "./pages/WhiteboardPage";
import WhiteboardDashboard from "./pages/WhiteboardDashboard";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const AppRoutes = () => {
  const { isOnboarded } = useUser();

  if (!isOnboarded) {
    return (
      <Routes>
        <Route path="*" element={<OnboardingPage />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/tasks" element={<TasksPage />} />
      <Route path="/study-rooms" element={<StudyRoomsPage />} />
      <Route path="/flashcards" element={<FlashcardsPage />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="/store" element={<StorePage />} />
      <Route path="/whiteboard" element={<WhiteboardDashboard />} />
      <Route path="/whiteboard/:id" element={<WhiteboardPage />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <UserProvider>
        <CartProvider>
          <TimerProvider>
            <TooltipProvider>
              <Toaster />
              <Sonner />
              <BrowserRouter>
                <AppRoutes />
              </BrowserRouter>
            </TooltipProvider>
          </TimerProvider>
        </CartProvider>
      </UserProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
