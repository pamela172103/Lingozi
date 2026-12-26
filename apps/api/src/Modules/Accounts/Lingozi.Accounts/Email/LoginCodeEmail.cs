using System.Net;

namespace Lingozi.Accounts.Email;

/// <summary>Builds the email with the 6-digit code (Vietnamese). Never includes anything besides the code and its validity.</summary>
public static class LoginCodeEmail
{
    public static EmailMessage Build(string to, LoginCodePayload payload)
    {
        ArgumentNullException.ThrowIfNull(payload);
        var text =
            $"Mã xác nhận Lingozi của bạn là {payload.Code}.\n\n" +
            $"Mã có hiệu lực {payload.ValidMinutes} phút và chỉ dùng được một lần.\n" +
            "Nếu bạn không yêu cầu mã này, hãy bỏ qua thư này.";
        var html =
            "<p>Mã xác nhận Lingozi của bạn là:</p>" +
            $"<p style=\"font-size:28px;font-weight:700;letter-spacing:6px\">{WebUtility.HtmlEncode(payload.Code)}</p>" +
            $"<p>Mã có hiệu lực {payload.ValidMinutes} phút và chỉ dùng được một lần.</p>" +
            "<p>Nếu bạn không yêu cầu mã này, hãy bỏ qua thư này.</p>";
        return new EmailMessage(to, "Mã xác nhận Lingozi", text, html);
    }
}
