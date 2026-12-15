"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import bn from "../locales/bn.json";
import { interpolateSiteTokens } from "@/config/siteConfig";

const localeStore = { bn };
const localeLoaders = {
  en: () => import("../locales/en.json").then((m) => m.default || m),
  ar: () => import("../locales/ar.json").then((m) => m.default || m),
};
const resolvedValueCache = new Map();

const LanguageContext = createContext();

function resolveTranslationValue(val) {
  if (typeof val === "string") {
    return interpolateSiteTokens(val);
  }
  if (Array.isArray(val)) {
    return val.map((item) => resolveTranslationValue(item));
  }
  if (val && typeof val === "object") {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      out[k] = resolveTranslationValue(v);
    }
    return out;
  }
  return val;
}

function lookupRawTranslation(dict, keys) {
  let val = dict;
  for (const k of keys) {
    if (val && typeof val === "object" && k in val) {
      val = val[k];
    } else {
      return undefined;
    }
  }
  return val;
}

async function loadLocaleDict(lang) {
  if (localeStore[lang] || !localeLoaders[lang]) return localeStore[lang];
  try {
    const mod = await localeLoaders[lang]();
    localeStore[lang] = mod;
    return mod;
  } catch (err) {
    console.error(`Failed to load locale "${lang}":`, err);
    return null;
  }
}

export const LanguageProvider = ({ children }) => {
  const [language, setLanguageState] = useState("bn");
  const [loadedLocalesVersion, setLoadedLocalesVersion] = useState(0);

  // Load saved language preference on mount (default Bengali)
  useEffect(() => {
    const storedLang = localStorage.getItem("lang");
    if (storedLang && storedLang !== "bn" && ["en", "ar"].includes(storedLang)) {
      let active = true;
      loadLocaleDict(storedLang).then(() => {
        if (active) {
          setLoadedLocalesVersion((v) => v + 1);
          setLanguageState(storedLang);
        }
      });
      return () => {
        active = false;
      };
    }
  }, []);

  const setLanguage = useCallback((lang) => {
    if (["en", "bn", "ar"].includes(lang)) {
      localStorage.setItem("lang", lang);
      if (localeStore[lang]) {
        setLanguageState(lang);
      } else {
        loadLocaleDict(lang).then(() => {
          setLoadedLocalesVersion((v) => v + 1);
          setLanguageState(lang);
        });
      }
    }
  }, []);

  const dir = language === "ar" ? "rtl" : "ltr";

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("dir", dir);
    root.setAttribute("lang", language);
  }, [language, dir]);

  const t = useCallback(
    (key, params = null) => {
      if (!key) return "";
      const activeDict = localeStore[language] || localeStore.bn;
      const cacheKey = `${language}:${loadedLocalesVersion}:${key}`;

      let resolved = resolvedValueCache.get(cacheKey);
      if (resolved === undefined) {
        const keys = key.split(".");
        let raw = lookupRawTranslation(activeDict, keys);
        if (raw === undefined && activeDict !== localeStore.bn) {
          raw = lookupRawTranslation(localeStore.bn, keys);
        }
        resolved = raw !== undefined ? resolveTranslationValue(raw) : key;
        resolvedValueCache.set(cacheKey, resolved);
      }

      if (!params || typeof resolved !== "string") return resolved;
      return resolved.replace(/\{([a-zA-Z0-9_]+)\}/g, (_, p) =>
        params[p] !== undefined && params[p] !== null
          ? String(params[p])
          : `{${p}}`,
      );
    },
    [language, loadedLocalesVersion],
  );

  const contextValue = useMemo(
    () => ({ language, setLanguage, dir, t }),
    [language, setLanguage, dir, t],
  );

  return (
    <LanguageContext.Provider value={contextValue}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
};
