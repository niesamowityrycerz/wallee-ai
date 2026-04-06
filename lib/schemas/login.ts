import { z } from "zod";

const emailPattern =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

export const loginSchema = z.object({
  email: z
    .string()
    .min(1, "Email address must be filled")
    .regex(emailPattern, "Please enter a valid email address"),
  password: z.string().min(1, "Password must be filled"),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
