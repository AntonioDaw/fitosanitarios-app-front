import { DefaultSession, DefaultUser } from "next-auth";

declare module "next-auth" {
  interface User extends DefaultUser {
    role?: string;  // agrega role opcional
    token?: string;
    laravelExpiresAt?: number;
  }

  interface Session {
    user: {
      id: string;
      role?: string;
    } & DefaultSession["user"];
  }

}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    token?: string;
    role?: string;
    laravelExpiresAt?: number;
  }
}
