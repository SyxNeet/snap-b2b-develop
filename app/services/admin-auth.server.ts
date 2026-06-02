import { redirect } from "@remix-run/node";
import { Authenticator } from "remix-auth";
import { FormStrategy } from "remix-auth-form";
import { sessionStorage } from "./session.server";

interface User {
  id: number;
  name: string;
  role: string;
  account: string;
  password: string;
}

export let authenticator = new Authenticator<User | null>();

authenticator.use(
  new FormStrategy(async ({ form }) => {
    let email = form.get("account");
    let password = form.get("password");

    return await login(email, password);
  }),

  "user-pass",
);

export async function authenticateAdmin(request: Request, returnTo?: string) {
  let session = await sessionStorage.getSession(request.headers.get("cookie"));
  let user = session.get("user");
  if (user) return user;
  if (returnTo) session.set("returnTo", returnTo);
  throw redirect("/admin/login", {
    headers: { "Set-Cookie": await sessionStorage.commitSession(session) },
  });
}

async function login(
  account: FormDataEntryValue | null,
  password: FormDataEntryValue | null,
): Promise<User | null> {
  if (!account || !password) {
    throw new Error("Email and password are required");
  }

  // Simulate a database call to find the user
  const users: User[] = [
    {
      id: 1,
      name: "Alice",
      role: "admin",
      account: "admin",
      password: "qG$1ZRQeUjW$oK",
    },
    {
      id: 2,
      name: "Duc Long",
      role: "user",
      account: ".",
      password: ".",
    },
  ];

  const user = users.find(
    (user) => user.account === account && user.password === password, // This is just a placeholder check
  );

  if (!user) {
    throw new Error("Invalid email or password");
  }

  return user;
}
