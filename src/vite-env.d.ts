/// <reference types="vite/client" />

// The variables this site reads at build time. Only names that start with
// VITE_ reach the page; Vite leaves every other variable out.
interface ImportMetaEnv {
  readonly VITE_GREETING?: string;
}
