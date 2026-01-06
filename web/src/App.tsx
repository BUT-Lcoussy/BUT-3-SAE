import { BrowserRouter, Routes, Route } from "react-router-dom";
import { PromptPage } from "./pages/PromptPage";
import { DashboardPage } from "./pages/DashboardPage";
import { FloatingMenu } from "./components/FloatingMenu";

export function App() {
  return (
    <BrowserRouter>
      <FloatingMenu />

      <Routes>
        <Route path="/" element={<PromptPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
