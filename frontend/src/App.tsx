import React from "react";
import CssBaseline from "@mui/material/CssBaseline";
import AppTheme from "./shared-theme/AppTheme";
import AppRoutes from "./routes";
import AIChatbot from "./components/AIChatbot";
import "./App.css";

function App() {
  return (
    <AppTheme>
      <CssBaseline enableColorScheme />
      <AppRoutes />
      <AIChatbot />
    </AppTheme>
  );
}

export default App;