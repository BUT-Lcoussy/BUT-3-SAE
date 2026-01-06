import { NavLink } from "react-router-dom";

export function FloatingMenu() {
  const base =
    "px-4 py-2 rounded-lg text-sm font-medium transition";
  const active =
    "bg-indigo-600 text-white";
  const inactive =
    "bg-slate-800 text-slate-300 hover:bg-slate-700";

  return (
    <div className="fixed top-4 left-4 z-50 flex gap-2">
      <NavLink
        to="/"
        className={({ isActive }) =>
          `${base} ${isActive ? active : inactive}`
        }
      >
        Éditeur de prompt
      </NavLink>

      <NavLink
        to="/dashboard"
        className={({ isActive }) =>
          `${base} ${isActive ? active : inactive}`
        }
      >
        Dashboard
      </NavLink>
    </div>
  );
}
