"use client";

import React from "react";
import { ToastContainer } from "react-toastify";
import { LanguageProvider } from "@/context/LanguageContext";
import NavigationProgressBar from "@/components/common/NavigationProgressBar";
import BrowserLifecycleGuard from "@/components/common/BrowserLifecycleGuard";

const Providers = ({ children }) => {
  return (
    <LanguageProvider>
      <NavigationProgressBar />
      <BrowserLifecycleGuard />
      <div>
        {children}
        <ToastContainer />
      </div>
    </LanguageProvider>
  );
};

export default Providers;