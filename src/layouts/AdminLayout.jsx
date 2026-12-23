import Notifications from "./Notifications";
import Brand from "../components/common/Brand";
import {
  useEffect, useRef,
} from "react";

import {
  Link,
  NavLink,
  Outlet,
  useNavigate, useLocation,
} from "react-router-dom";

import {
  useAuth,
} from "../context/AuthContext";

import NavIcon from "../components/public/NavIcon";
import ThemeToggle from "../components/common/ThemeToggle";
import Seo from "../components/common/Seo";

const NAVIGATION = [
  { to: "/admin/quotes", label: "Cotizaciones", menuIcon: "layers" },
  { to: "/admin/crm", label: "CRM", menuIcon: "user" },
  { to: "/admin/commercial-projects", label: "Proyectos comerciales", menuIcon: "work" },
  {
    to: "/admin",
    label: "Dashboard",
    icon: "home",
    end: true,
  },
  {
    to: "/admin/projects",
    label: "Proyectos",
    menuIcon: "work",
  },
  {
    to: "/admin/bookings",
    label: "Reservas",
    icon: "calendar",
  },
  {
    to: "/admin/testimonials",
    label: "Testimonios",
    menuIcon: "chat",
  },
  {
    to: "/admin/leads",
    label: "Contactos",
    icon: "mail",
  },
  {
    to: "/admin/experiences",
    label: "Experiencias",
    menuIcon: "user",
  },
  {
    to: "/admin/certifications",
    label: "Certificaciones",
    menuIcon: "shield",
  },
  {
    to: "/admin/services",
    label: "Servicios",
    menuIcon: "layers",
  },
  {
    to: "/admin/consulting-services",
    label: "Asesorías",
    icon: "chat",
  },
  {
    to: "/admin/availability",
    label: "Disponibilidad",
    menuIcon: "calendar",
  },
];

function AdminLayout() {
  const {
    user,
    logout,
  } = useAuth();

  const navigate =
    useNavigate();

  const handleLogout = () => {
    logout();

    navigate(
      "/admin/login",
      {
        replace: true,
      }
    );
  };

  return (
    <div
      className="
        jd-admin theme-page
        min-h-screen
      "
    >
      <Seo
        title="Administración"
        description="Panel privado de administración del portafolio."
        canonicalPath="/admin"
        noIndex
      />

      {/* DESKTOP SIDEBAR */}

      <aside
        className="
          theme-border
          fixed
          inset-y-0
          left-0
          z-40
          hidden
          w-64
          border-r
          bg-[var(--theme-bg-secondary)]
          lg:flex
          lg:flex-col
        "
      >
        <SidebarContent />
      </aside>

      <AdminTabs />

      {/* CONTENT */}

      <div className="lg:pl-64">
        <header
          className="
            theme-border
            sticky
            top-0
            z-30
            flex
            h-16
            items-center
            justify-between
            border-b
            bg-[var(--theme-bg-page)]
            px-4
            backdrop-blur-xl
            sm:px-6
          "
          style={{
            background:
              "color-mix(in srgb, var(--theme-bg-page) 88%, transparent)",
          }}
        >
          <div
            className="
              flex
              items-center
              gap-3
            "
          >
            <div>
              <p
                className="
                  theme-muted
                  text-[10px]
                  uppercase
                  tracking-[0.16em]
                "
              >
                Juan.dev
              </p>

              <p
                className="
                  theme-title
                  text-sm
                  font-semibold
                "
              >
                Panel administrativo
              </p>
            </div>
          </div>

          <div
            className="
              flex
              items-center
              gap-2
              sm:gap-3
            "
          >
            <Notifications key={user?.id || user?.email} account={user?.id || user?.email}/>
            <ThemeToggle />

            <span
              className="
                theme-muted
                hidden
                text-sm
                md:block
              "
            >
              {user?.first_name}
            </span>

            <button
              type="button"
              onClick={
                handleLogout
              }
              className="
                theme-btn-secondary
                rounded-xl
                px-3
                py-2.5
                text-xs
                font-semibold
                sm:px-4
              "
            >
              <span
                className="hidden sm:inline"
              >
                Cerrar sesión
              </span>

              <span
                className="sm:hidden"
              >
                Salir
              </span>
            </button>
          </div>
        </header>

        <main
          className="
            p-4
            sm:p-6
            lg:p-8
          "
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function SidebarContent() {
  return (
    <>
      <div
        className="
          flex
          items-start
          justify-between
          p-6
        "
      >
        <div>
          <Link
            to="/"
            className="jd-brand"
          >
            <Brand />
          </Link>

          <p
            className="
              theme-eyebrow
              mt-3
              text-[9px]
              font-semibold
              uppercase
              tracking-[0.2em]
            "
          >
            Administración
          </p>
        </div>

      </div>

      <nav aria-label="Administración"
        className="
          flex-1
          space-y-1
          overflow-y-auto
          px-3
          pb-6
        "
      >
        {NAVIGATION.map(
          (item) => (
            <AdminLink
              key={item.to}
              {...item}
            />
          )
        )}
      </nav>

      <div
        className="
          theme-border
          border-t
          p-4
        "
      >
        <Link
          to="/"
          className="
            theme-text
            flex
            items-center
            justify-between
            rounded-xl
            px-3
            py-3
            text-xs
            font-medium
            transition
            hover:bg-[var(--theme-accent-soft)]
            hover:text-[var(--theme-accent)]
          "
        >
          Ver portafolio

          <span aria-hidden="true">
            ↗
          </span>
        </Link>
      </div>
    </>
  );
}

function AdminLink({
  to,
  label,
  end = false,
  onClick,
}) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      className={({
        isActive,
      }) =>
        `
          block
          rounded-xl
          border
          px-4
          py-3
          text-sm
          font-medium
          transition-all
          duration-200

          ${
            isActive
              ? `
                border-[var(--theme-accent)]
                bg-[var(--theme-accent-soft)]
                text-[var(--theme-accent)]
              `
              : `
                border-transparent
                text-[var(--theme-text-secondary)]
                hover:bg-[var(--theme-bg-card)]
                hover:text-[var(--theme-text-primary)]
              `
          }
        `
      }
    >
      {label}
    </NavLink>
  );
}

const tabs = NAVIGATION.filter(item => item.icon);
const extras = NAVIGATION.filter(item => !item.icon);

function AdminTabs() {
  const drawer = useRef(null);
  const { pathname } = useLocation();
  const moreActive = extras.some(item => item.to === pathname);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 64rem)");
    const close = () => drawer.current?.close();
    close();
    desktop.addEventListener("change", close);
    return () => desktop.removeEventListener("change", close);
  }, [pathname]);

  return (
    <>
      <nav className="admin-tabs" aria-label="Accesos rápidos">
        {tabs.map(({ to, end, label, icon }) => (
          <NavLink key={to} to={to} end={end}>
            <NavIcon name={icon} />
            {end ? "Inicio" : label}
          </NavLink>
        ))}
        <button type="button" aria-haspopup="dialog" aria-controls="admin-more"
          className={moreActive ? "active" : ""}
          onClick={() => drawer.current.showModal()}>
          <NavIcon name="menu" />
          Menú
        </button>
      </nav>
      <dialog ref={drawer} id="admin-more" aria-labelledby="admin-more-title"
        onClick={event => {
          if (event.target === event.currentTarget) drawer.current.close();
        }}>
        <div className="p-4">
          <div className="mb-4 flex items-center justify-between">
            <h2 id="admin-more-title" className="font-semibold">Administración</h2>
            <button type="button" className="theme-icon-button" aria-label="Cerrar menú"
              onClick={() => drawer.current.close()}>
              <NavIcon name="close" />
            </button>
          </div>
          <nav aria-label="Menú de administración">
            {[
              ["Gestión comercial", ["quotes", "leads", "bookings", "consulting-services", "availability", "services"]],
              ["Portafolio", ["projects", "testimonials", "experiences", "certifications"]],
            ].map(([title, routes]) => (
              <section key={title}>
                <h3 className="theme-eyebrow px-3 py-2 text-xs uppercase">{title}</h3>
                {routes.map(route => {
                  const item = NAVIGATION.find(entry => entry.to === `/admin/${route}`);
                  return (
                    <NavLink key={item.to} to={item.to} onClick={() => drawer.current.close()}>
                      <NavIcon name={item.icon || item.menuIcon} size={18} />
                      {item.label}
                    </NavLink>
                  );
                })}
              </section>
            ))}
          </nav>
          <Link to="/" className="theme-link mt-4 block py-3 text-sm">Ver portafolio ↗</Link>
        </div>
      </dialog>
    </>
  );
}

export default AdminLayout;
