// src/pages/khachhang/Login.jsx
import { useContext, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { AuthContext } from "../../contexts/AuthContext";
import PasswordInput from "../../components/common/PasswordInput";
import AuthShell, {
  AuthAlert,
  authInputCls,
  authLabelCls,
} from "../../components/auth/AuthShell";
import { toApiError } from "../../config/http";

const Login = () => {
  const { user, loginKhachHang } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const notice = location.state?.message || "";
  // Đăng nhập xong quay lại đúng trang khách đang xem (popup đặt phòng gửi `state.from`).
  const from = location.state?.from || "/phong";

  // Đã đăng nhập bằng tài khoản khách ⇒ vào thẳng trang đang xem
  if (user?.role?.toLowerCase() === "customer") {
    return <Navigate to={from} replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await loginKhachHang(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      const apiError = toApiError(err);
      setError(apiError.errors?.[0]?.message || apiError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      accentIcon="person"
      title="Đăng nhập khách hàng"
      subtitle="Tìm phòng, đặt phòng và theo dõi đơn của bạn."
      asideTitle="Đăng nhập để xem phòng và giá theo khung giờ"
      highlights={[
        "Giá niêm yết theo từng ngày và từng khung giờ",
        "Xem ảnh, tiện nghi và lịch giá 30 ngày",
        "Theo dõi thông tin tài khoản của bạn",
      ]}
      footer={
        <>
          Chưa có tài khoản?{" "}
          <Link
            to="/register"
            className="font-semibold text-primary underline decoration-primary/30 underline-offset-4 hover:text-primary-container"
          >
            Đăng ký ngay
          </Link>
        </>
      }
      bottomLink={
        <Link to="/chon-vai-tro" className="text-on-surface-variant hover:text-primary">
          ← Chọn vai trò khác
        </Link>
      }
    >
      {notice && <AuthAlert tone="success">{notice}</AuthAlert>}
      {error && <AuthAlert>{error}</AuthAlert>}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="kh-email" className={authLabelCls}>
            Email <span className="text-error">*</span>
          </label>
          <input
            id="kh-email"
            type="email"
            name="KH_Email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="ban@example.com"
            className={authInputCls}
          />
        </div>

        <div>
          <label htmlFor="kh-password" className={authLabelCls}>
            Mật khẩu <span className="text-error">*</span>
          </label>
          <PasswordInput
            id="kh-password"
            name="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={authInputCls}
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-on-primary transition hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? (
            <>
              <span className="material-symbols-outlined animate-spin text-[20px]">
                progress_activity
              </span>
              Đang đăng nhập...
            </>
          ) : (
            <>
              <span className="material-symbols-outlined text-[20px]">login</span>
              Đăng nhập
            </>
          )}
        </button>
      </form>
    </AuthShell>
  );
};

export default Login;
