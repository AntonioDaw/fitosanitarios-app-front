import NextAuth, { type NextAuthConfig } from "next-auth"
import { encode } from 'next-auth/jwt';
import CredentialsProvider from "next-auth/providers/credentials"
import z from "zod";
import { requestLaravel } from './app/lib/laravel';

export const userCredentials = z.object({
  email: z.string().email({ message: 'Email no válido' }),
  password: z.string().min(6, { message: 'La contraseña debe tener al menos 6 caracteres' }),
});

const laravelIdentity = z.object({
  id: z.coerce.string(),
  name: z.string(),
  role: z.enum(['admin', 'user']),
  expires_at: z.number().int().positive(),
});

const laravelLogin = laravelIdentity.extend({ token: z.string().min(1) });
const sessionMaxAge = 60 * 60;

export const authOptions: NextAuthConfig = {
  session: { strategy: 'jwt', maxAge: sessionMaxAge },
  jwt: {
    /** La rotación de Auth.js nunca amplía el vencimiento del JWT de Laravel. */
    encode: (params) => {
      const maxAge = params.maxAge ?? sessionMaxAge;
      const expiresAt = params.token?.laravelExpiresAt;
      const remaining = expiresAt === undefined ? maxAge : expiresAt - Math.floor(Date.now() / 1000);
      return encode({ ...params, maxAge: Math.max(0, Math.min(maxAge, remaining)) });
    },
  },
  providers: [
    CredentialsProvider({
      authorize: async credentials => {

        const parseCredentials = userCredentials.safeParse(credentials);

        if (!parseCredentials.success) {

          return null;
        }

        const { email, password } = parseCredentials.data;

        try {
          const login = await requestLaravel('/api/login', {
            method: "POST",
            body: JSON.stringify({ email, password })
          });

          if (login.status === 401 || login.status === 422) return null;
          if (!login.ok) throw new Error('Laravel no está disponible para autenticar.');
          const user = laravelLogin.parse(await login.json());
          return { id: user.id, name: user.name, role: user.role, token: user.token, laravelExpiresAt: user.expires_at };
        } catch {
          throw new Error('No se pudo confirmar la autenticación con Laravel.');
        }
      }
    })
  ],
  callbacks: {
    async jwt({ token, user, trigger }) {
      if (trigger === "signIn" && user) {
        token.id = user.id;
        token.name = user.name;
        token.role = user.role;
        token.token = user.token;
        token.laravelExpiresAt = user.laravelExpiresAt;
        return token;
      }

      if (!token.token || (token.laravelExpiresAt !== undefined && token.laravelExpiresAt <= Date.now() / 1000)) {
        return null;
      }

      try {
        const response = await requestLaravel('/api/me', {
          headers: { Authorization: `Bearer ${token.token}` },
        });
        if (!response.ok) return null;

        const identity = laravelIdentity.parse(await response.json());
        if (identity.expires_at <= Date.now() / 1000) return null;

        return { ...token, id: identity.id, name: identity.name, role: identity.role, laravelExpiresAt: identity.expires_at };
      } catch {
        return null;
      }
    },
    async session({ session, token }) {
      session.user.id = token.id ?? token.sub ?? '';
      session.user.name = token.name;
      session.user.role = token.role;
      if (token.laravelExpiresAt !== undefined) {
        return {
          ...session,
          expires: new Date(Math.min(Date.parse(session.expires), token.laravelExpiresAt * 1000)).toISOString(),
        };
      }
      return session;
    }
  },
  events: {
    async signOut(event) {
      if (!('token' in event) || !event.token?.token) return;

      try {
        const response = await requestLaravel('/api/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${event.token.token}` },
        });
        if (!response.ok && response.status !== 401) {
          console.error('Laravel no pudo revocar la sesión.', response.status);
        }
      } catch {
        console.error('No se pudo contactar a Laravel al cerrar la sesión.');
      }
    },
  }
};

export const { auth, handlers, signIn, signOut } = NextAuth(authOptions);
