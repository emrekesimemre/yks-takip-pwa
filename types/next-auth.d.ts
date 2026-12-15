import "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      staffId?: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      isAdmin?: boolean;
      isTeacher?: boolean;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    staffId?: string;
    isAdmin?: boolean;
    isTeacher?: boolean;
  }
}
