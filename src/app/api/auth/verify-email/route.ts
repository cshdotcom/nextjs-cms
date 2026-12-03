import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET: Verify email with token (user clicks link from email)
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');

    if (!token) {
      return new NextResponse(
        `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>验证失败</title></head>
<body style="display:flex;justify-content:center;align-items:center;min-height:100vh;font-family:system-ui;background:#f5f5f5;">
<div style="text-align:center;padding:2rem;background:white;border-radius:1rem;box-shadow:0 2px 10px rgba(0,0,0,0.1);">
<h1 style="color:#ef4444;margin-bottom:0.5rem;">✗ 验证失败</h1>
<p style="color:#666;">验证令牌不能为空</p>
<a href="/admin/login" style="display:inline-block;margin-top:1rem;padding:0.5rem 1.5rem;background:#10b981;color:white;border-radius:0.5rem;text-decoration:none;">前往登录</a>
</div></body></html>`,
        { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      );
    }

    const user = await db.admin.findFirst({
      where: { emailVerifyToken: token },
    });

    if (!user) {
      return new NextResponse(
        `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>验证失败</title></head>
<body style="display:flex;justify-content:center;align-items:center;min-height:100vh;font-family:system-ui;background:#f5f5f5;">
<div style="text-align:center;padding:2rem;background:white;border-radius:1rem;box-shadow:0 2px 10px rgba(0,0,0,0.1);">
<h1 style="color:#ef4444;margin-bottom:0.5rem;">✗ 验证失败</h1>
<p style="color:#666;">无效的验证令牌，请重新申请验证</p>
<a href="/admin/login" style="display:inline-block;margin-top:1rem;padding:0.5rem 1.5rem;background:#10b981;color:white;border-radius:0.5rem;text-decoration:none;">前往登录</a>
</div></body></html>`,
        { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      );
    }

    // Mark email as verified and clear token
    await db.admin.update({
      where: { id: user.id },
      data: {
        emailVerified: true,
        emailVerifyToken: null,
      },
    });

    await db.systemLog.create({
      data: {
        level: 'info',
        module: 'email',
        action: 'verify_success',
        message: `Email verified for ${user.email || user.username}`,
        userId: user.id,
      },
    });

    // Return HTML page for verification success
    return new NextResponse(
      `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>邮箱验证成功</title></head>
<body style="display:flex;justify-content:center;align-items:center;min-height:100vh;font-family:system-ui;background:#f5f5f5;">
<div style="text-align:center;padding:2rem;background:white;border-radius:1rem;box-shadow:0 2px 10px rgba(0,0,0,0.1);">
<h1 style="color:#10b981;margin-bottom:0.5rem;">✓ 邮箱验证成功</h1>
<p style="color:#666;">您的邮箱已成功验证，可以正常使用所有功能。</p>
<a href="/admin/login" style="display:inline-block;margin-top:1rem;padding:0.5rem 1.5rem;background:#10b981;color:white;border-radius:0.5rem;text-decoration:none;">前往登录</a>
</div></body></html>`,
      { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  } catch (error) {
    console.error('Email verify error:', error);
    return new NextResponse(
      `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>验证失败</title></head>
<body style="display:flex;justify-content:center;align-items:center;min-height:100vh;font-family:system-ui;background:#f5f5f5;">
<div style="text-align:center;padding:2rem;background:white;border-radius:1rem;box-shadow:0 2px 10px rgba(0,0,0,0.1);">
<h1 style="color:#ef4444;margin-bottom:0.5rem;">✗ 验证失败</h1>
<p style="color:#666;">验证过程中发生错误，请稍后重试</p>
<a href="/admin/login" style="display:inline-block;margin-top:1rem;padding:0.5rem 1.5rem;background:#10b981;color:white;border-radius:0.5rem;text-decoration:none;">前往登录</a>
</div></body></html>`,
      { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }
}
