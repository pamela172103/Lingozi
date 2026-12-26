import { fireEvent, screen, waitFor } from "@testing-library/react";

import { renderWithIntl } from "@/test/intl";

import { ForgotForm } from "./forgot-form";
import { LoginForm } from "./login-form";
import { RegisterForm } from "./register-form";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
const authRequest = vi.fn();
vi.mock("@/lib/auth/api", () => ({ authRequest: (...args: unknown[]) => authRequest(...args) }));

const type = (label: string | RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const failure = (error: string, extra: object = {}) => ({ error, minutes: 1, remaining: 0, ...extra });

beforeEach(() => {
  replace.mockReset();
  authRequest.mockReset();
});

describe("LoginForm", () => {
  it("signs in and opens the app", async () => {
    authRequest.mockResolvedValue(null);
    renderWithIntl(<LoginForm />);
    type("Email", " An@Example.com ");
    type("Mật khẩu", "secret-12");
    press("Đăng nhập");

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
    expect(authRequest).toHaveBeenCalledWith(
      "login",
      { email: "an@example.com", password: "secret-12" },
      expect.any(Function),
    );
  });

  it("points at the first field that is missing and sends nothing", () => {
    renderWithIntl(<LoginForm />);
    press("Đăng nhập");
    expect(screen.getByLabelText("Email")).toHaveFocus();
    expect(screen.getByRole("alert")).toHaveTextContent("Email không đúng định dạng.");
    type("Email", "an@example.com");
    press("Đăng nhập");
    expect(screen.getByLabelText("Mật khẩu")).toHaveFocus();
    expect(authRequest).not.toHaveBeenCalled();
  });

  it("explains a refusal, with the way in for accounts from before passwords", async () => {
    authRequest.mockResolvedValue(failure("wrongCredentials"));
    renderWithIntl(<LoginForm />);
    type("Email", "an@example.com");
    type("Mật khẩu", "wrong");
    press("Đăng nhập");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Email hoặc mật khẩu không đúng. Nếu trước đây bạn vào bằng mã 6 số",
    );
    expect(replace).not.toHaveBeenCalled();
  });

  it("shows Google and Facebook as not available yet, and the password on request", () => {
    renderWithIntl(<LoginForm />);
    expect(screen.getByRole("button", { name: /Google/u })).toBeDisabled();
    expect(screen.getByRole("button", { name: /Facebook/u })).toBeDisabled();
    press("Hiện mật khẩu");
    expect(screen.getByLabelText("Mật khẩu")).toHaveAttribute("type", "text");
  });
});

describe("RegisterForm", () => {
  function fill(password: string, repeat = password) {
    type("Email", "an@example.com");
    type("Mật khẩu", password);
    type("Nhập lại mật khẩu", repeat);
    press("Tạo tài khoản");
  }

  it("checks the password before sending", () => {
    renderWithIntl(<RegisterForm />);
    fill("short");
    expect(screen.getByRole("alert")).toHaveTextContent("Mật khẩu cần ít nhất 8 ký tự.");
    fill("secret-12", "secret-13");
    expect(screen.getByRole("alert")).toHaveTextContent("Hai mật khẩu chưa giống nhau.");
    expect(authRequest).not.toHaveBeenCalled();
  });

  it("sends an email that already has an account to sign-in", async () => {
    authRequest.mockResolvedValue(failure("emailTaken"));
    renderWithIntl(<RegisterForm />);
    fill("secret-12");
    expect(await screen.findByRole("alert")).toHaveTextContent("Email này đã có tài khoản. Đăng nhập");
  });

  it("creates the account once and opens the app", async () => {
    authRequest.mockResolvedValue(null);
    renderWithIntl(<RegisterForm />);
    fill("secret-12");
    press("Đang tạo tài khoản");
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
    expect(authRequest).toHaveBeenCalledTimes(1);
  });
});

describe("ForgotForm", () => {
  it("sends a code, then sets the new password with it", async () => {
    authRequest.mockResolvedValue(null);
    renderWithIntl(<ForgotForm />);
    type("Email", "an@example.com");
    press("Gửi mã");
    await waitFor(() => expect(screen.getByLabelText("Mã 6 số")).toHaveFocus());
    type("Mã 6 số", "123456");
    type("Mật khẩu mới", "secret-12");
    press("Đặt mật khẩu");
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
    expect(authRequest).toHaveBeenLastCalledWith(
      "password/reset",
      { email: "an@example.com", code: "123456", password: "secret-12" },
      expect.any(Function),
    );
  });

  it("says so when the site cannot send email", async () => {
    authRequest.mockResolvedValue(failure("emailUnavailable"));
    renderWithIntl(<ForgotForm />);
    type("Email", "an@example.com");
    press("Gửi mã");
    expect(await screen.findByRole("alert")).toHaveTextContent("chưa gửi được email");
    expect(screen.queryByLabelText("Mã 6 số")).not.toBeInTheDocument();
  });
});
