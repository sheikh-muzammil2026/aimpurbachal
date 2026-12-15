"use client";

import React from "react";
import { ToastContainer } from "react-toastify";
import { LanguageProvider } from "@/context/LanguageContext";
import NavigationProgressBar from "@/components/shared/NavigationProgressBar";

const Providers = ({ children }) => {
  return (
    <LanguageProvider>
      <NavigationProgressBar />
      <div>
        {children}
        <ToastContainer />
      </div>
    </LanguageProvider>
  );
};

export default Providers;