import nodemailer, { type TransportOptions } from "nodemailer";

export interface EmailTheme {
  h: number;
  s: number;
  b: number;
  mode?: "light" | "dark";
}

const DEFAULT_EMAIL_THEME: EmailTheme = {
  h: 240,
  s: 4,
  b: 10,
  mode: "light",
};

function resolveEmailPalette(theme: EmailTheme = DEFAULT_EMAIL_THEME) {
  const { h, s, b, mode = "light" } = theme;
  const sat = s < 6 ? 0 : s;

  if (mode === "dark") {
    const accentL = Math.max(58, Math.min(78, Math.round(b * 0.78)));
    return {
      bg: sat === 0 ? "#121215" : `hsl(${h}, ${Math.min(sat, 26)}%, 10%)`,
      grid: `hsla(${h}, ${sat}%, 85%, 0.06)`,
      card: sat === 0 ? "#18181b" : `hsl(${h}, ${Math.min(sat, 22)}%, 14%)`,
      surface: sat === 0 ? "#222226" : `hsl(${h}, ${Math.min(sat, 20)}%, 18%)`,
      ink: sat === 0 ? "#f4f4f5" : `hsl(${h}, ${Math.min(sat, 30)}%, 92%)`,
      muted: sat === 0 ? "#a1a1aa" : `hsl(${h}, ${Math.min(sat, 25)}%, 68%)`,
      accent: sat === 0 ? "#a1a1aa" : `hsl(${h}, ${Math.min(sat, 75)}%, ${accentL}%)`,
      border: `hsla(${h}, ${sat}%, 88%, 0.22)`,
      borderSoft: `hsla(${h}, ${sat}%, 88%, 0.12)`,
      shadow: "rgba(0, 0, 0, 0.45)",
    };
  }

  const inkL = Math.max(8, Math.min(26, Math.round(b * 0.28)));
  const accentL = Math.max(25, Math.min(50, Math.round(b * 0.5)));

  return {
    bg: sat === 0 ? "#F4F4F5" : `hsl(${h}, ${Math.min(sat, 38)}%, 95%)`,
    grid: `hsla(${h}, ${sat}%, ${inkL}%, 0.06)`,
    card: "#FAFAF9",
    surface: "#FFFFFF",
    ink: `hsl(${h}, ${sat}%, ${inkL}%)`,
    muted: `hsla(${h}, ${sat}%, ${inkL}%, 0.65)`,
    accent: `hsl(${h}, ${sat}%, ${accentL}%)`,
    border: `hsla(${h}, ${sat}%, ${inkL}%, 0.22)`,
    borderSoft: `hsla(${h}, ${sat}%, ${inkL}%, 0.12)`,
    shadow: `hsla(${h}, ${sat}%, ${inkL}%, 0.12)`,
  };
}

function buildOtpEmailHtml(otp: string, theme?: EmailTheme) {
  const p = resolveEmailPalette(theme);

  return `
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Password Reset OTP</title>
  </head>
  <body style="margin: 0; padding: 32px 16px; background-color: ${p.bg}; background-image: linear-gradient(to right, ${p.grid} 1px, transparent 1px), linear-gradient(to bottom, ${p.grid} 1px, transparent 1px); background-size: 24px 24px; color: ${p.ink}; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 440px; background-color: ${p.card}; border: 1px solid ${p.border}; border-radius: 6px; box-shadow: 4px 4px 0 0 ${p.shadow}; overflow: hidden;">
            <tr>
              <td style="padding: 20px 24px 16px; border-bottom: 1px solid ${p.borderSoft};">
                <p style="margin: 0 0 6px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; text-transform: uppercase; letter-spacing: 2px; color: ${p.accent};">
                  auth / password reset
                </p>
                <h1 style="margin: 0; font-size: 20px; font-weight: 600; letter-spacing: -0.02em; color: ${p.ink};">
                  Verify your reset code
                </h1>
              </td>
            </tr>
            <tr>
              <td style="padding: 22px 24px;">
                <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.5; color: ${p.muted};">
                  Enter this 6-digit verification code to set a new password for your Todo App account:
                </p>
                <div style="margin: 0 0 18px; padding: 14px 18px; background-color: ${p.surface}; border: 1px solid ${p.border}; border-radius: 6px; text-align: center; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 30px; font-weight: 700; letter-spacing: 8px; color: ${p.ink};">
                  ${otp}
                </div>
                <p style="margin: 0; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; line-height: 1.6; color: ${p.muted};">
                  &bull; Expires in <strong>10 minutes</strong><br />
                  &bull; If you didn&apos;t request this, you can safely ignore this email.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding: 12px 24px; border-top: 1px solid ${p.borderSoft}; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 10px; text-transform: uppercase; letter-spacing: 1.5px; color: ${p.muted};">
                workspace / tasks
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
  `.trim();
}

export async function sendOtpEmail(to: string, otp: string, theme?: EmailTheme) {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;

  if (!user || !pass) {
    throw new Error("GMAIL_USER or GMAIL_APP_PASSWORD is missing");
  }

  const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user, pass },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
    // Force IPv4 so cloud containers without IPv6 routing don't stall on DNS/connect
    family: 4,
  } as TransportOptions);

  await transporter.sendMail({
    from: `Todo App <${user}>`,
    to,
    subject: `Your password reset OTP: ${otp}`,
    text: `Your 6-digit password reset OTP is: ${otp}\n\nThis code expires in 10 minutes. If you did not request this, you can safely ignore this email.`,
    html: buildOtpEmailHtml(otp, theme),
  });
}
