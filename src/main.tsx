import {registerMobileEvents} from "./lib/mobile";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { registerPwa } from "./pwa/registerPwa";
import { AuthProvider } from "./providers/AuthProvider";
import "@fontsource/chakra-petch/400.css";
import "@fontsource/chakra-petch/700.css";
import "@fontsource/sora/400.css";
import "@fontsource/sora/600.css";
import "@fontsource/space-mono/400.css";
import "@fontsource/space-mono/700.css";
import "./styles/global.css";
import "./styles/responsive.css";
import "./styles/hub-enhancements.css";
import "./styles/pwa.css";
import "./styles/ux.css";
import "./styles/galileo-theme.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: false,
    },
  },
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);

registerPwa();

registerMobileEvents();
