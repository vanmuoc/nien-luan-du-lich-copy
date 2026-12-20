// src/components/auth/AuthShell.jsx
//
// Khung chung cho 3 trang đăng nhập (UC-KS-TAIKHOAN-01, UC-KH-TAIKHOAN-01):
// cột giới thiệu bên trái (chỉ hiện từ `lg`) + card form bên phải.
// Component chỉ nhận props và render, không gọi API, không đọc localStorage (FE-CP-01).

import { Link } from "react-router-dom";

/** Ô nhập có icon bên trái, dùng chung cho cả 3 trang (FE-FRM-01..05). */
export const authInputCls =
  "w-full rounded-lg border border-outline-variant bg-surface-container-low py-2.5 pl-10 pr-4 text-sm text-on-surface transition focus:border-primary focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/30";

/** Nhãn trường dùng chung. */
export const authLabelCls = "mb-1 block text-sm font-medium text-on-surface";

/**
 * Khối thông báo trong card: lỗi hoặc thành công.
 * @param {{tone?: 'error'|'success', children: import('react').ReactNode}} props
 */
export const AuthAlert = ({ tone = "error", children }) => (
  <div
    role={tone === "error" ? "alert" : "status"}
    className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-sm ${
      tone === "error"
        ? "border-error/30 bg-error-container text-on-error-container"
        : "border-emerald-200 bg-emerald-50 text-emerald-800"
    }`}
  >
    <span className="material-symbols-outlined text-[18px]">
      {tone === "error" ? "error" : "check_circle"}
    </span>
    <span>{children}</span>
  </div>
);

/**
 * @param {{
 *   accentIcon?: string,
 *   title: string,
 *   subtitle?: string,
 *   asideTitle: string,
 *   highlights?: string[],
 *   mobileLink?: { to: string, label: string },
 *   footer?: import('react').ReactNode,
 *   bottomLink?: import('react').ReactNode,
 *   children: import('react').ReactNode,
 * }} props
 */
const AuthShell = ({
  accentIcon = "login",
  title,
  subtitle = "",
  asideTitle,
  highlights = [],
  mobileLink = { to: "/phong", label: "Xem phòng" },
  footer = null,
  bottomLink = null,
  children,
}) => (
  <div className="grid min-h-dvh bg-background lg:grid-cols-2">
    {/* Cột giới thiệu: chỉ hiện từ lg để không chiếm chỗ trên mobile (FE-RSP-01..18) */}
    <aside className="hidden flex-col justify-between bg-primary p-10 text-on-primary lg:flex xl:p-14">
      <Link
        to="/phong"
        className="flex w-fit items-center gap-3"
        title="Về danh sách phòng"
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
          <span className="material-symbols-outlined text-2xl">
            travel_explore
          </span>
        </span>
        <span className="text-xl font-bold">Travel Hub</span>
      </Link>

      <div className="max-w-reading">
        <h1 className="text-3xl font-bold leading-tight">{asideTitle}</h1>
        <ul className="mt-6 space-y-3 text-sm text-primary-fixed/90">
          {highlights.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <span className="material-symbols-outlined text-[20px]">
                check_circle
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>

      <p className="text-xs text-primary-fixed/70">
        Sàn TMĐT du lịch &amp; đặt phòng khách sạn
      </p>
    </aside>

    <main className="flex items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-between lg:hidden">
          <Link to="/phong" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-on-primary">
              <span className="material-symbols-outlined text-[20px]">
                travel_explore
              </span>
            </span>
            <span className="text-lg font-bold text-on-surface">Travel Hub</span>
          </Link>
          {mobileLink && (
            <Link
              to={mobileLink.to}
              className="text-sm font-medium text-primary hover:underline"
            >
              {mobileLink.label}
            </Link>
          )}
        </div>

        <div className="rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <span className="material-symbols-outlined text-2xl">
                {accentIcon}
              </span>
            </span>
            <div className="min-w-0">
              <h2 className="text-2xl font-bold text-on-surface">{title}</h2>
              {subtitle && (
                <p className="mt-0.5 text-sm text-on-surface-variant">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="mt-5 space-y-4">{children}</div>

          {footer && (
            <p className="mt-5 text-center text-sm text-on-surface-variant">
              {footer}
            </p>
          )}
        </div>

        {bottomLink && <p className="mt-4 text-center text-sm">{bottomLink}</p>}
      </div>
    </main>
  </div>
);

export default AuthShell;
