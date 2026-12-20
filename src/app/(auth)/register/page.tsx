"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { signUp } from "@/lib/auth/client";
import { registerSchema } from "@/lib/validators";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

type RegisterFormValues = z.infer<typeof registerSchema>;

function getPasswordStrength(pw: string): { score: number; label: string } {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 1) return { score: 25, label: "Weak" };
  if (score === 2) return { score: 50, label: "Fair" };
  if (score === 3) return { score: 75, label: "Good" };
  return { score: 100, label: "Strong" };
}

export default function RegisterPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = React.useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
  });

  const passwordValue = watch("password") || "";
  const strength = getPasswordStrength(passwordValue);

  async function onSubmit(values: RegisterFormValues) {
    setSubmitting(true);
    try {
      const res = await signUp.email({
        name: values.name,
        email: values.email,
        password: values.password,
      });
      if (res.error) {
        toast.error(res.error.message || "Could not create account");
        return;
      }
      toast.success("Account created");
      router.push("/dashboard");
      router.refresh();
    } catch {
      toast.error("Registration failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader className="border-b border-border pb-5">
        <CardTitle className="text-[22px] font-normal tracking-[-0.02em]">
          Create account
        </CardTitle>
        <p className="text-[13px] text-muted-foreground">
          Save plans, compare years, and export statements
        </p>
      </CardHeader>
      <CardContent className="pt-5">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name" className="text-[13px] font-normal text-text-secondary">
              Full name
            </Label>
            <Input
              id="name"
              placeholder="Tanvir Ahmed"
              autoComplete="name"
              {...register("name")}
            />
            {errors.name && (
              <p className="text-[12px] text-destructive">{errors.name.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-[13px] font-normal text-text-secondary">
              Email
            </Label>
            <Input
              id="email"
              type="email"
              placeholder="name@example.com"
              autoComplete="email"
              {...register("email")}
            />
            {errors.email && (
              <p className="text-[12px] text-destructive">{errors.email.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-[13px] font-normal text-text-secondary">
              Password
            </Label>
            <Input
              id="password"
              type="password"
              placeholder="Minimum 8 characters"
              autoComplete="new-password"
              {...register("password")}
            />
            {passwordValue.length > 0 && (
              <div className="space-y-1 pt-1">
                <div className="h-1 w-full rounded-full bg-secondary overflow-hidden">
                  <div
                    className="h-full bg-primary transition-[width] duration-200"
                    style={{ width: `${strength.score}%` }}
                  />
                </div>
                <p className="text-[11px] font-mono text-muted-foreground">
                  {strength.label}
                </p>
              </div>
            )}
            {errors.password && (
              <p className="text-[12px] text-destructive">{errors.password.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirmPassword" className="text-[13px] font-normal text-text-secondary">
              Confirm password
            </Label>
            <Input
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              {...register("confirmPassword")}
            />
            {errors.confirmPassword && (
              <p className="text-[12px] text-destructive">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>

          <Button type="submit" variant="accent" className="w-full" disabled={submitting}>
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Create account
          </Button>
        </form>
      </CardContent>
      <CardFooter className="justify-center border-t border-border pt-4 text-[13px] text-muted-foreground">
        Already have an account?
        <Link href="/login" className="ml-1.5 text-foreground underline underline-offset-4 hover:text-primary">
          Log in
        </Link>
      </CardFooter>
    </Card>
  );
}
