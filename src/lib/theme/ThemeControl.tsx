import { useLocale } from "../i18n/locale";
import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";

const modes = [
  { value: "system", Icon: Monitor },
  { value: "light", Icon: Sun },
  { value: "dark", Icon: Moon },
] as const;

export const ThemeControl = () => {
  const { tr } = useLocale();
  const [theme, setTheme] = useState<string>("system");
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme ?? "system");
  }, []);

  return (
    <div className="theme-control" role="group" aria-label={tr.appearance}>
      {modes.map(({ value, Icon }) => (
        <button
          key={value}
          type="button"
          aria-label={tr[value]}
          title={tr[value]}
          aria-pressed={theme === value}
          onClick={() => {
            if (value === "system")
              delete document.documentElement.dataset.theme;
            else document.documentElement.dataset.theme = value;
            setTheme(value);
            try {
              localStorage.setItem("showm8.theme", value);
            } catch {}
          }}
        >
          <Icon size={16} aria-hidden="true" />
        </button>
      ))}
    </div>
  );
};
