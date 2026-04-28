import nodemailer from "nodemailer";
import dotenv from "dotenv";
dotenv.config();

export const sendEmailMessage = async ({
  to,
  subject,
  message,
  html,
  verificationCode,
  title,
  introText,
  codeLabel,
  footerText,
}) => {
  try {
    const gmailUser = process.env.GMAIL_USERNAME?.trim();
    const gmailPass = process.env.GMAIL_PASSWORD?.replace(/\s+/g, "");
    const gmailFrom = process.env.GMAIL_FROM?.trim() || gmailUser;
    const appName = process.env.APP_NAME?.trim() || "FreshCart";
    const currentYear = new Date().getFullYear();

    if (!gmailUser || !gmailPass) {
      throw new Error("Missing Gmail credentials in environment variables");
    }

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: gmailUser,
        pass: gmailPass,
      },
    });

    const resolvedTitle = title || "Verification required";
    const resolvedIntro =
      introText ||
      "Please use the secure one-time code below to continue your request.";
    const resolvedCodeLabel = codeLabel || "Verification code";
    const resolvedFooterText =
      footerText ||
      "This code will expire in 1 hour. If you did not request this email, you can safely ignore it.";
    const resolvedPreview = `${resolvedTitle} from ${appName}. ${resolvedFooterText}`;
    const shopUrl = process.env.BASE_URL?.trim() || "#";
    const facebookUrl = process.env.FRESHCART_FACEBOOK_URL?.trim() || "#";
    const instagramUrl = process.env.FRESHCART_INSTAGRAM_URL?.trim() || "#";
    const linkedinUrl = process.env.FRESHCART_LINKEDIN_URL?.trim() || "#";

    const contentHtml =
      html ||
      `
        <p style="margin: 0 0 18px; font-size: 15px; line-height: 25px; color: #475467;">
          ${resolvedIntro}
        </p>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin: 0 0 18px; border-collapse: collapse;">
          <tr>
            <td style="border: 1px solid #d8eadf; border-radius: 24px; background: linear-gradient(135deg, #f6fff9 0%, #effcf4 60%, #fff8ee 100%); padding: 28px; text-align: center;">
              <p style="margin: 0 0 10px; font-size: 11px; line-height: 18px; font-weight: 700; letter-spacing: 1.8px; text-transform: uppercase; color: #137a44;">
                ${resolvedCodeLabel}
              </p>
              <p style="margin: 0; font-size: 36px; line-height: 42px; font-weight: 800; letter-spacing: 9px; color: #101828;">
                ${verificationCode || "######"}
              </p>
            </td>
          </tr>
        </table>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin: 0 0 18px; border-collapse: separate; border-spacing: 10px 0;">
          <tr>
            <td width="33.33%" style="padding: 14px 10px; border-radius: 16px; background-color: #f7fbf8; border: 1px solid #dbe7df; text-align: center;">
              <div style="font-size: 18px; line-height: 20px;">&#128722;</div>
              <div style="margin-top: 8px; font-size: 12px; line-height: 18px; font-weight: 700; color: #344054;">Cart</div>
            </td>
            <td width="33.33%" style="padding: 14px 10px; border-radius: 16px; background-color: #f7fbf8; border: 1px solid #dbe7df; text-align: center;">
              <div style="font-size: 18px; line-height: 20px;">&#128274;</div>
              <div style="margin-top: 8px; font-size: 12px; line-height: 18px; font-weight: 700; color: #344054;">Secure</div>
            </td>
            <td width="33.33%" style="padding: 14px 10px; border-radius: 16px; background-color: #f7fbf8; border: 1px solid #dbe7df; text-align: center;">
              <div style="font-size: 18px; line-height: 20px;">&#128666;</div>
              <div style="margin-top: 8px; font-size: 12px; line-height: 18px; font-weight: 700; color: #344054;">Delivery</div>
            </td>
          </tr>
        </table>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin: 0 0 20px; border-collapse: collapse;">
          <tr>
            <td style="padding: 14px 16px; border-radius: 16px; background-color: #fffaf0; border: 1px solid #f4e0b7; font-size: 13px; line-height: 22px; color: #7a5d17; text-align: center;">
              Keep this code private. FreshCart will never ask for it outside the app.
            </td>
          </tr>
        </table>
        <p style="margin: 0; font-size: 13px; line-height: 22px; color: #667085; text-align: center;">
          ${resolvedFooterText}
        </p>
      `;

    const styledHtml = `
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <title>${resolvedTitle}</title>
        </head>
        <body style="margin: 0; padding: 0; background-color: #f3f7f4; font-family: Arial, Helvetica, sans-serif; color: #101828;">
          <div style="display: none; max-height: 0; overflow: hidden; opacity: 0;">
            ${resolvedPreview}
          </div>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f3f7f4; padding: 28px 12px;">
            <tr>
              <td align="center">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 640px; border-collapse: collapse;">
                  <tr>
                    <td style="padding: 0 0 16px;">
                      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse: collapse;">
                        <tr>
                          <td style="font-size: 28px; line-height: 32px; font-weight: 800; color: #14804a;">
                            Fresh<span style="color: #f59e0b;">Cart</span>
                          </td>
                         
                        </tr>
                      </table>
                    </td>
                  </tr>
                  <tr>
                    <td style="background-color: #ffffff; border-radius: 30px; overflow: hidden; box-shadow: 0 18px 50px rgba(16, 24, 40, 0.08);">
                      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse: collapse;">
                        <tr>
                          <td style="padding: 30px 36px; background: linear-gradient(135deg, #0f8a4b 0%, #16a34a 58%, #f59e0b 100%);">
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse: collapse;">
                              <tr>
                                <td>
                                  <p style="margin: 0 0 10px; font-size: 12px; line-height: 18px; font-weight: 700; letter-spacing: 1.8px; text-transform: uppercase; color: #dcfce7;">
                                    FreshCart account security
                                  </p>
                                  <h1 style="margin: 0; font-size: 30px; line-height: 36px; font-weight: 800; color: #ffffff;">
                                    ${resolvedTitle}
                                  </h1>
                                </td>
                              </tr>
                              <tr>
                                <td style="padding-top: 20px;">
                                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse: collapse;">
                                    <tr>
                                      <td align="center">
                                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 470px; margin: 0 auto; border-collapse: separate; border-spacing: 0; background-color: rgba(255, 255, 255, 0.14); border: 1px solid rgba(255, 255, 255, 0.22); border-radius: 18px; table-layout: fixed;">
                                          <tr>
                                            <td width="33.33%" align="center" style="padding: 12px 8px; border-right: 1px solid rgba(255, 255, 255, 0.18);">
                                              <p style="margin: 0; font-size: 16px; line-height: 18px;">&#128722;</p>
                                              <p style="margin: 6px 0 0; font-size: 11px; line-height: 16px; font-weight: 700; color: #ffffff;">
                                                Smart cart
                                              </p>
                                            </td>
                                            <td width="33.33%" align="center" style="padding: 12px 8px; border-right: 1px solid rgba(255, 255, 255, 0.18);">
                                              <p style="margin: 0; font-size: 16px; line-height: 18px;">&#128274;</p>
                                              <p style="margin: 6px 0 0; font-size: 11px; line-height: 16px; font-weight: 700; color: #ffffff;">
                                                Safe access
                                              </p>
                                            </td>
                                            <td width="33.33%" align="center" style="padding: 12px 8px;">
                                              <p style="margin: 0; font-size: 16px; line-height: 18px;">&#128666;</p>
                                              <p style="margin: 6px 0 0; font-size: 11px; line-height: 16px; font-weight: 700; color: #ffffff;">
                                                Fast delivery
                                              </p>
                                            </td>
                                          </tr>
                                        </table>
                                      </td>
                                    </tr>
                                  </table>
                                </td>
                              </tr>
                            </table>
                          </td>
                        </tr>
                        <tr>
                          <td style="padding: 32px 36px;">
                            ${contentHtml}
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding: 16px 0 0; text-align: center;">
                      <table role="presentation" cellspacing="0" cellpadding="0" style="margin: 0 auto; border-collapse: separate; border-spacing: 10px 0;">
                        <tr>
                          <td>
                            <a href="${facebookUrl}" style="display: inline-block; width: 38px; height: 38px; line-height: 38px; border-radius: 999px; background-color: #ffffff; border: 1px solid #d0d5dd; color: #1877f2; text-decoration: none; font-size: 16px; font-weight: 700; text-align: center;">f</a>
                          </td>
                          <td>
                            <a href="${instagramUrl}" style="display: inline-block; width: 38px; height: 38px; line-height: 38px; border-radius: 999px; background-color: #ffffff; border: 1px solid #d0d5dd; color: #e4405f; text-decoration: none; font-size: 14px; font-weight: 700; text-align: center;">ig</a>
                          </td>
                          <td>
                            <a href="${linkedinUrl}" style="display: inline-block; width: 38px; height: 38px; line-height: 38px; border-radius: 999px; background-color: #ffffff; border: 1px solid #d0d5dd; color: #0a66c2; text-decoration: none; font-size: 14px; font-weight: 700; text-align: center;">in</a>
                          </td>
                          <td>
                            <a href="${shopUrl}" style="display: inline-block; width: 38px; height: 38px; line-height: 38px; border-radius: 999px; background-color: #ffffff; border: 1px solid #d0d5dd; color: #14804a; text-decoration: none; font-size: 16px; text-align: center;">&#128722;</a>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding: 18px 16px 0; text-align: center;">
                      <p style="margin: 0; font-size: 12px; line-height: 20px; color: #98a2b3;">
                        ${appName} account email | Safe access to your cart, orders, and profile
                      </p>
                      <p style="margin: 8px 0 0; font-size: 12px; line-height: 20px; color: #98a2b3;">
                        © ${currentYear} ${appName}. All rights reserved.
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `;

    const plainText =
      message ||
      `${resolvedTitle}. ${resolvedCodeLabel}: ${
        verificationCode || "######"
      }. ${resolvedFooterText}`;

    const mailOptions = {
      from: gmailFrom,
      to,
      subject,
      text: plainText,
      html: styledHtml,
    };

    const res = await transporter.sendMail(mailOptions);
    console.log("✅ Email sent successfully:", res.messageId);
  } catch (err) {
    console.error("❌ Email sending error:", err);
    throw new Error("There was an error sending the email. Try again later!");
  }
};
