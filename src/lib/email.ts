import nodemailer from 'nodemailer';
import { db } from '@/lib/db';

interface SmtpConfig {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
  fromName: string;
  secure: boolean;
}

async function getSmtpConfig(): Promise<SmtpConfig | null> {
  try {
    const keys = ['smtp_host', 'smtp_port', 'smtp_user', 'smtp_pass', 'smtp_from', 'smtp_from_name', 'smtp_secure'];
    const configs = await db.siteConfig.findMany({
      where: { key: { in: keys } },
    });

    const configMap: Record<string, string> = {};
    for (const c of configs) {
      configMap[c.key] = c.value;
    }

    if (!configMap.smtp_host || !configMap.smtp_user) {
      return null;
    }

    return {
      host: configMap.smtp_host,
      port: parseInt(configMap.smtp_port || '465', 10),
      user: configMap.smtp_user,
      pass: configMap.smtp_pass || '',
      from: configMap.smtp_from || configMap.smtp_user,
      fromName: configMap.smtp_from_name || configMap.smtp_from || 'CMS',
      secure: configMap.smtp_secure !== 'false',
    };
  } catch {
    return null;
  }
}

function createTransporter(config: SmtpConfig) {
  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.user,
      pass: config.pass,
    },
  });
}

function getEmailBaseHtml(title: string, content: string): string {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
</head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#10b981,#059669);padding:32px 40px;">
              <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:700;">${title}</h1>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:32px 40px;color:#3f3f46;font-size:15px;line-height:1.7;">
              ${content}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding:20px 40px;background:#fafafa;border-top:1px solid #e4e4e7;">
              <p style="margin:0;color:#a1a1aa;font-size:12px;text-align:center;">
                此邮件由系统自动发送，请勿直接回复。
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function sendEmail(to: string, subject: string, html: string): Promise<boolean> {
  const config = await getSmtpConfig();

  if (!config) {
    console.log(`[Email] SMTP not configured. Logging email instead:`);
    console.log(`  To: ${to}`);
    console.log(`  Subject: ${subject}`);
    console.log(`  HTML length: ${html.length}`);
    return false;
  }

  try {
    const transporter = createTransporter(config);
    await transporter.sendMail({
      from: `"${config.fromName}" <${config.from}>`,
      to,
      subject,
      html,
    });
    console.log(`[Email] Sent to ${to}: ${subject}`);
    return true;
  } catch (error) {
    console.error(`[Email] Failed to send to ${to}:`, error);
    return false;
  }
}

// --- Email Functions ---

export async function sendVerificationEmail(
  email: string,
  token: string,
  username: string
): Promise<boolean> {
  const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
  const verifyUrl = `${baseUrl}/api/auth/verify-email?token=${token}`;

  const html = getEmailBaseHtml(
    '验证您的邮箱',
    `
    <p>您好，<strong>${username}</strong>！</p>
    <p>请点击下方按钮验证您的邮箱地址：</p>
    <table width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0;">
      <tr>
        <td align="center">
          <a href="${verifyUrl}" style="display:inline-block;background:linear-gradient(135deg,#10b981,#059669);color:#ffffff;padding:12px 32px;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px;">
            验证邮箱
          </a>
        </td>
      </tr>
    </table>
    <p style="color:#71717a;font-size:13px;">如果按钮无法点击，请复制以下链接到浏览器打开：</p>
    <p style="color:#10b981;font-size:13px;word-break:break-all;">${verifyUrl}</p>
    <p style="color:#71717a;font-size:13px;">此链接有效期为24小时。如果您没有注册此账号，请忽略此邮件。</p>
    `
  );

  return sendEmail(email, '验证您的邮箱', html);
}

export async function sendPasswordResetEmail(
  email: string,
  token: string,
  username: string
): Promise<boolean> {
  const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
  const resetUrl = `${baseUrl}/admin/reset-password?token=${token}`;

  const html = getEmailBaseHtml(
    '重置您的密码',
    `
    <p>您好，<strong>${username}</strong>！</p>
    <p>我们收到了您的密码重置请求。请点击下方按钮重置密码：</p>
    <table width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0;">
      <tr>
        <td align="center">
          <a href="${resetUrl}" style="display:inline-block;background:linear-gradient(135deg,#10b981,#059669);color:#ffffff;padding:12px 32px;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px;">
            重置密码
          </a>
        </td>
      </tr>
    </table>
    <p style="color:#71717a;font-size:13px;">如果按钮无法点击，请复制以下链接到浏览器打开：</p>
    <p style="color:#10b981;font-size:13px;word-break:break-all;">${resetUrl}</p>
    <p style="color:#71717a;font-size:13px;">此链接有效期为1小时。如果您没有请求重置密码，请忽略此邮件，您的密码不会被更改。</p>
    `
  );

  return sendEmail(email, '重置您的密码', html);
}

export async function sendWelcomeEmail(
  email: string,
  username: string
): Promise<boolean> {
  const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
  const loginUrl = `${baseUrl}/admin/login`;

  const html = getEmailBaseHtml(
    '欢迎加入',
    `
    <p>您好，<strong>${username}</strong>！🎉</p>
    <p>欢迎注册！您的账号已成功创建。</p>
    <table width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0;">
      <tr>
        <td align="center">
          <a href="${loginUrl}" style="display:inline-block;background:linear-gradient(135deg,#10b981,#059669);color:#ffffff;padding:12px 32px;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px;">
            前往登录
          </a>
        </td>
      </tr>
    </table>
    <p style="color:#71717a;font-size:13px;">请及时验证您的邮箱以使用全部功能。</p>
    `
  );

  return sendEmail(email, '欢迎加入', html);
}

export async function sendNotificationEmail(
  to: string,
  subject: string,
  message: string
): Promise<boolean> {
  const html = getEmailBaseHtml(
    subject,
    `
    <p>${message}</p>
    `
  );

  return sendEmail(to, subject, html);
}

export async function sendTestEmail(to: string): Promise<{ success: boolean; error?: string }> {
  const config = await getSmtpConfig();

  if (!config) {
    return { success: false, error: 'SMTP未配置，请在站点设置中配置SMTP信息' };
  }

  try {
    const transporter = createTransporter(config);
    const html = getEmailBaseHtml(
      '测试邮件',
      `
      <p>这是一封测试邮件，用于验证SMTP配置是否正确。</p>
      <p style="color:#10b981;font-weight:600;">✓ SMTP配置正常！</p>
      <table style="margin-top:16px;font-size:13px;color:#71717a;">
        <tr><td style="padding:4px 8px 4px 0;">SMTP服务器：</td><td>${config.host}:${config.port}</td></tr>
        <tr><td style="padding:4px 8px 4px 0;">发件人：</td><td>${config.fromName} &lt;${config.from}&gt;</td></tr>
        <tr><td style="padding:4px 8px 4px 0;">SSL/TLS：</td><td>${config.secure ? '已启用' : '未启用'}</td></tr>
        <tr><td style="padding:4px 8px 4px 0;">发送时间：</td><td>${new Date().toLocaleString('zh-CN')}</td></tr>
      </table>
      `
    );

    await transporter.sendMail({
      from: `"${config.fromName}" <${config.from}>`,
      to,
      subject: '测试邮件 - SMTP配置验证',
      html,
    });

    return { success: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : '未知错误';
    return { success: false, error: message };
  }
}
