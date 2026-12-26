import { fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { renderToString } from "react-dom/server";

import messages from "../../../messages/vi.json";

import { LoginForm } from "./login-form";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));

// On a slow connection people type before the page's code runs.
it("keeps text typed before the code ran and does not let the browser send the form by itself", () => {
  const ui = (
    <NextIntlClientProvider locale="vi" messages={messages}>
      <LoginForm />
    </NextIntlClientProvider>
  );
  const container = document.body.appendChild(document.createElement("div"));
  container.innerHTML = renderToString(ui);
  const submit = () => screen.getByRole("button", { name: "Đăng nhập" });
  expect(submit()).toBeDisabled();
  screen.getByLabelText<HTMLInputElement>("Email").value = "an@example.com";

  render(ui, { container, hydrate: true });
  expect(submit()).toBeEnabled();
  fireEvent.change(screen.getByLabelText("Mật khẩu"), { target: { value: "secret-12" } });
  expect(screen.getByLabelText("Email")).toHaveValue("an@example.com");
});
