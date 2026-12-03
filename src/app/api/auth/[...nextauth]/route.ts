import NextAuth from 'next-auth';
import { NextRequest } from 'next/server';
import { createAuthOptions } from '@/lib/auth';

/**
 * Extract rememberMe flag from the request body.
 * NextAuth credential provider sends credentials as form data in POST requests.
 * We clone the request to avoid consuming the original body.
 */
async function extractRememberMe(req: NextRequest): Promise<boolean> {
  try {
    if (req.method === 'POST') {
      const cloned = req.clone();
      const contentType = cloned.headers.get('content-type') || '';

      if (contentType.includes('application/x-www-form-urlencoded')) {
        const text = await cloned.text();
        const params = new URLSearchParams(text);
        return params.get('rememberMe') === 'true';
      } else if (contentType.includes('application/json')) {
        const body = await cloned.json();
        return body?.rememberMe === 'true';
      }
    }
  } catch {
    // Failed to parse body, use default
  }
  return false;
}

const handler = async (req: NextRequest, context: { params: Promise<{ nextauth: string[] }> }) => {
  // Extract rememberMe from request to configure session duration dynamically
  const rememberMe = await extractRememberMe(req);
  const authOptions = createAuthOptions(rememberMe);
  return NextAuth(authOptions)(req, context);
};

export { handler as GET, handler as POST };
