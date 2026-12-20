// src/pages/auth/ChonVaiTro.jsx
//
// Cổng đăng nhập chung: khách hàng / khách sạn / quản trị viên sàn.
// Chỉ điều hướng bằng router, không gọi API, không chứa nghiệp vụ (FE-CP-01).
import { Link } from "react-router-dom";

const roles = [
  {
    id: "customer",
    title: "Khách hàng",
    description:
      "Tìm phòng theo ngày và khung giờ, đặt phòng và theo dõi đơn của bạn.",
    path: "/login",
    icon: "person",
    tone: "bg-emerald-600/10 text-emerald-700",
  },
  {
    id: "hotel",
    title: "Khách sạn",
    description: "Quản lý phòng, giá, dịch vụ, ảnh và đơn đặt phòng.",
    path: "/hotel/login",
    icon: "hotel",
    tone: "bg-secondary/10 text-secondary",
  },
  {
    id: "admin",
    title: "Quản trị viên sàn",
    description:
      "Duyệt khách sạn, phòng, quản lý phí sàn và thống kê toàn hệ thống.",
    path: "/admin/login",
    icon: "admin_panel_settings",
    tone: "bg-primary/10 text-primary",
  },
];

const ChonVaiTro = () => (
  <div className="flex min-h-dvh flex-col bg-background">
    <header className="border-b border-outline-variant/70 bg-surface-container-lowest">
      <div className="flex w-full items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          to="/phong"
          className="flex min-w-0 items-center gap-2"
          title="Về danh sách phòng"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-on-primary">
            <span className="material-symbols-outlined text-[20px]">
              travel_explore
            </span>
          </span>
          <span className="truncate text-lg font-bold text-on-surface">
            Travel Hub
          </span>
        </Link>
        <Link
          to="/phong"
          className="text-sm font-medium text-primary hover:underline"
        >
          Xem phòng
        </Link>
      </div>
    </header>

    <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="w-full max-w-5xl">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-on-surface sm:text-4xl">
            Chọn vai trò đăng nhập
          </h1>
          <p className="mx-auto mt-2 max-w-reading text-sm text-on-surface-variant">
            Khách hàng, khách sạn và quản trị viên sàn dùng chung một cổng đăng
            nhập. Chọn đúng vai trò để vào trang quản lý tương ứng.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {roles.map((role) => (
            <Link
              key={role.id}
              to={role.path}
              className="group flex flex-col rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              <span
                className={`flex h-12 w-12 items-center justify-center rounded-xl ${role.tone}`}
              >
                <span className="material-symbols-outlined text-2xl">
                  {role.icon}
                </span>
              </span>
              <span className="mt-4 text-lg font-bold text-on-surface group-hover:text-primary">
                {role.title}
              </span>
              <span className="mt-1 flex-1 text-sm text-on-surface-variant">
                {role.description}
              </span>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary">
                Đăng nhập
                <span className="material-symbols-outlined text-[18px] transition group-hover:translate-x-0.5">
                  arrow_forward
                </span>
              </span>
            </Link>
          ))}
        </div>

        <p className="mt-8 text-center text-sm text-on-surface-variant">
          Chưa có tài khoản khách hàng?{" "}
          <Link
            to="/register"
            className="font-semibold text-primary hover:underline"
          >
            Tạo tài khoản
          </Link>
        </p>
      </div>
    </main>
  </div>
);

export default ChonVaiTro;
