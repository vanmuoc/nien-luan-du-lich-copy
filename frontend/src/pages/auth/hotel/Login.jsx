// src/pages/auth/hotel/Login.jsx
import { useState, useContext } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { AuthContext } from "../../../contexts/AuthContext";
import PasswordInput from "../../../components/common/PasswordInput";
import AuthShell, {
  AuthAlert,
  authInputCls,
  authLabelCls,
} from "../../../components/auth/AuthShell";

const HotelLogin = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { loginHotel } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  // Thông báo chuyển từ trang đăng ký (không dùng alert)
  const notice = location.state?.message || "";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await loginHotel(email, password);
      navigate("/hotel");
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || "Sai email hoặc mật khẩu!",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      accentIcon="hotel"
      title="Đăng nhập khách sạn"
      subtitle="Dành cho tài khoản khách sạn trên sàn."
      asideTitle="Quản lý khách sạn: phòng, giá theo khung giờ và đơn đặt phòng"
      highlights={[
        "Cập nhật phòng, giá và tình trạng còn phòng",
        "Quản lý dịch vụ, voucher và ảnh khách sạn",
        "Theo dõi đơn đặt phòng và doanh thu",
      ]}
      footer={
        <>
          Chưa có tài khoản?{" "}
          <Link
            to="/hotel/register"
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
          <label htmlFor="hotel-email" className={authLabelCls}>
            Email khách sạn <span className="text-error">*</span>
          </label>
          <div className="relative">
            <span className="material-symbols-outlined pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-lg text-outline">
              mail
            </span>
            <input
              id="hotel-email"
              type="email"
              name="KS_Email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="hotel@domain.com"
              className={authInputCls}
            />
          </div>
        </div>

        <div>
          <label htmlFor="hotel-password" className={authLabelCls}>
            Mật khẩu <span className="text-error">*</span>
          </label>
          <PasswordInput
            id="hotel-password"
            name="password"
            icon="lock"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
            placeholder="••••••••"
            className={authInputCls}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-on-primary transition hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <>
              <span className="material-symbols-outlined animate-spin text-[20px]">
                progress_activity
              </span>
              Đang xử lý...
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

export default HotelLogin;
