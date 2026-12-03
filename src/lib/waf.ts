// Web Application Firewall (WAF) utilities

// In-memory rate limiter
const ipRequests = new Map<string, { count: number; resetAt: number }>();
const ipBlocks = new Map<string, { reason: string; blockedAt: number }>();

// Default WAF settings
const DEFAULT_WAF_SETTINGS = {
  rateLimitEnabled: true,
  rateLimitRequests: 100,
  rateLimitWindowMs: 60 * 1000, // 1 minute
  autoBanEnabled: true,
  autoBanThreshold: 5,
  autoBanWindowMs: 15 * 60 * 1000, // 15 minutes
  autoBanDurationMs: 60 * 60 * 1000, // 1 hour
  xssDetectionEnabled: true,
  sqlInjectionDetectionEnabled: true,
  wafLoggingEnabled: true,
};

export type WafSettings = typeof DEFAULT_WAF_SETTINGS;

export function getDefaultWafSettings(): WafSettings {
  return { ...DEFAULT_WAF_SETTINGS };
}

// SQL injection patterns
const SQL_PATTERNS = [
  /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|UNION|ALTER|CREATE|EXEC|EXECUTE)\b)/i,
  /('.*--)/i,
  /(\bOR\b\s+1\s*=\s*1)/i,
  /(\bAND\b\s+1\s*=\s*1)/i,
  /(;|\b)\s*(DROP|DELETE|TRUNCATE)\s+/i,
  /(\bUNION\b\s+ALL\b|\bUNION\b\s+SELECT\b)/i,
  /(\bCHAR\s*\(|\bCONCAT\s*\()/i,
  /(\bBENCHMARK\s*\(|\bSLEEP\s*\()/i,
  /(\bLOAD_FILE\s*\(|\bINTO\s+OUTFILE\b)/i,
];

// XSS patterns
const XSS_PATTERNS = [
  /<script[^>]*>.*<\/script>/i,
  /javascript\s*:/i,
  /on\w+\s*=\s*["']/i,
  /<iframe[^>]*>/i,
  /<object[^>]*>/i,
  /<embed[^>]*>/i,
  /eval\s*\(/i,
  /expression\s*\(/i,
  /document\.(cookie|write|location)/i,
  /window\.(location|open)/i,
];

export interface WafCheckResult {
  allowed: boolean;
  reason?: string;
  type?: 'rate_limit' | 'ip_blocked' | 'sql_injection' | 'xss' | 'auto_ban';
}

// Check if request is rate limited
export function checkRateLimit(ip: string, settings: WafSettings): WafCheckResult {
  if (!settings.rateLimitEnabled) {
    return { allowed: true };
  }

  const now = Date.now();
  const record = ipRequests.get(ip);

  if (!record || now > record.resetAt) {
    ipRequests.set(ip, { count: 1, resetAt: now + settings.rateLimitWindowMs });
    return { allowed: true };
  }

  record.count += 1;

  if (record.count > settings.rateLimitRequests) {
    return {
      allowed: false,
      reason: `Rate limit exceeded: ${record.count} requests in ${settings.rateLimitWindowMs / 1000}s`,
      type: 'rate_limit',
    };
  }

  return { allowed: true };
}

// Check if IP is blocked
export function checkIpBlocked(ip: string): WafCheckResult {
  const block = ipBlocks.get(ip);
  if (!block) return { allowed: true };

  // Auto-unblock after duration (default 1 hour)
  if (Date.now() - block.blockedAt > DEFAULT_WAF_SETTINGS.autoBanDurationMs) {
    ipBlocks.delete(ip);
    return { allowed: true };
  }

  return {
    allowed: false,
    reason: `IP blocked: ${block.reason}`,
    type: 'ip_blocked',
  };
}

// Block an IP
export function blockIp(ip: string, reason: string): void {
  ipBlocks.set(ip, { reason, blockedAt: Date.now() });
}

// Unblock an IP
export function unblockIp(ip: string): void {
  ipBlocks.delete(ip);
}

// Check for SQL injection patterns
export function checkSqlInjection(input: string, settings: WafSettings): WafCheckResult {
  if (!settings.sqlInjectionDetectionEnabled) return { allowed: true };

  for (const pattern of SQL_PATTERNS) {
    if (pattern.test(input)) {
      return {
        allowed: false,
        reason: `SQL injection pattern detected: ${pattern.source}`,
        type: 'sql_injection',
      };
    }
  }
  return { allowed: true };
}

// Check for XSS patterns
export function checkXss(input: string, settings: WafSettings): WafCheckResult {
  if (!settings.xssDetectionEnabled) return { allowed: true };

  for (const pattern of XSS_PATTERNS) {
    if (pattern.test(input)) {
      return {
        allowed: false,
        reason: `XSS pattern detected: ${pattern.source}`,
        type: 'xss',
      };
    }
  }
  return { allowed: true };
}

// Track failed login attempt and check for auto-ban
const failedLoginAttempts = new Map<string, { count: number; firstAttemptAt: number }>();

export function recordFailedLogin(ip: string, settings: WafSettings): WafCheckResult {
  if (!settings.autoBanEnabled) {
    return { allowed: true };
  }

  const now = Date.now();
  const record = failedLoginAttempts.get(ip);

  if (!record || now - record.firstAttemptAt > settings.autoBanWindowMs) {
    failedLoginAttempts.set(ip, { count: 1, firstAttemptAt: now });
    return { allowed: true };
  }

  record.count += 1;

  if (record.count >= settings.autoBanThreshold) {
    blockIp(ip, `Auto-banned after ${record.count} failed login attempts`);
    failedLoginAttempts.delete(ip);
    return {
      allowed: false,
      reason: `IP auto-banned after ${record.count} failed login attempts`,
      type: 'auto_ban',
    };
  }

  return { allowed: true };
}

// Reset failed login attempts on successful login
export function resetFailedLogins(ip: string): void {
  failedLoginAttempts.delete(ip);
}

// Run full WAF check on a request
export function runWafCheck(
  ip: string,
  url: string,
  query: string,
  settings: WafSettings
): WafCheckResult {
  // 1. Check if IP is blocked
  const blockCheck = checkIpBlocked(ip);
  if (!blockCheck.allowed) return blockCheck;

  // 2. Check rate limit
  const rateCheck = checkRateLimit(ip, settings);
  if (!rateCheck.allowed) return rateCheck;

  // 3. Check URL + query for SQL injection
  const sqlCheck = checkSqlInjection(url + query, settings);
  if (!sqlCheck.allowed) return sqlCheck;

  // 4. Check for XSS
  const xssCheck = checkXss(url + query, settings);
  if (!xssCheck.allowed) return xssCheck;

  return { allowed: true };
}

// Get current WAF stats for admin dashboard
export function getWafStats() {
  return {
    activeIpBlocks: ipBlocks.size,
    rateLimitedIps: Array.from(ipRequests.entries()).filter(
      ([, r]) => r.count > DEFAULT_WAF_SETTINGS.rateLimitRequests
    ).length,
    failedLoginIps: failedLoginAttempts.size,
    blockedIps: Array.from(ipBlocks.entries()).map(([ip, data]) => ({
      ip,
      reason: data.reason,
      blockedAt: new Date(data.blockedAt).toISOString(),
    })),
  };
}

// Clean up stale entries periodically
setInterval(() => {
  const now = Date.now();
  // Clean rate limiter
  for (const [ip, record] of ipRequests.entries()) {
    if (now > record.resetAt) {
      ipRequests.delete(ip);
    }
  }
  // Clean failed login attempts
  for (const [ip, record] of failedLoginAttempts.entries()) {
    if (now - record.firstAttemptAt > DEFAULT_WAF_SETTINGS.autoBanWindowMs) {
      failedLoginAttempts.delete(ip);
    }
  }
}, 5 * 60 * 1000); // Every 5 minutes
