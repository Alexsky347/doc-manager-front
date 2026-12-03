// Theme before the first paint (no light flash in dark mode); see src/lib/theme.ts.
// A file rather than an inline script: the Content Security Policy forbids inline scripts.
try {
  var theme = localStorage.getItem("theme");
  if (theme === "dark" || (theme !== "light" && matchMedia("(prefers-color-scheme: dark)").matches)) {
    document.documentElement.classList.add("dark");
  }
} catch (e) {}
