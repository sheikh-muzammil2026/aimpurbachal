"use client";

import React from "react";
import { ToastContainer } from "react-toastify";
import { LanguageProvider } from "@/context/LanguageContext";
import TopRouteProgressBar from "@/components/shared/TopRouteProgressBar";

const Providers = ({ children }) => {
  return (
    <LanguageProvider>
      <div>
        <TopRouteProgressBar />
        {children}
        <ToastContainer />
      </div>
    </LanguageProvider>
  );
};

export default Providers;