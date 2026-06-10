import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { App } from "./App";
import "./styles.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <TooltipProvider>
        <App />
        <Toaster
          theme="dark"
          position="bottom-center"
          toastOptions={{
            className: "!bg-zinc-900 !border-zinc-700 !text-zinc-100",
          }}
        />
      </TooltipProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
