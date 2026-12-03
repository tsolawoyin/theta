"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";

import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const inputClass =
  "h-11 rounded-xl border-input bg-background px-3.5 text-[14px] focus-visible:border-foreground/30 focus-visible:ring-2 focus-visible:ring-foreground/10";
const labelClass = "text-[12px] font-medium";
const quietLinkClass =
  "font-medium text-foreground underline-offset-4 transition-colors hover:underline";

export function SignUpForm({
  className,
  ...props
}: React.ComponentPropsWithoutRef<"div">) {
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    setIsLoading(true);
    setError(null);

    const trimmedEmail = email.trim();
    const trimmedUsername = username.trim();

    if (!trimmedEmail || !trimmedUsername) {
      setError("Email and username are required");
      setIsLoading(false);
      return;
    }
    // Referral boundary here....
    try {
      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: { username: trimmedUsername },
          // emailRedirectTo: `${window.location.origin}/protected`,
        },
      });
      if (error) throw error;
      if (!data.user) throw new Error("Unable to create user profile");

      const { error: profileError } = await supabase.from("users").upsert(
        {
          id: data.user.id,
          email: trimmedEmail,
          username: trimmedUsername,
        },
        { onConflict: "id" },
      );

      if (profileError) {
        if (profileError.code === "23505") {
          throw new Error("Username already taken");
        }
        throw profileError;
      }

      router.push("/");
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : "An error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={cn("w-full", className)} {...props}>
      <div>
        <h1 className="text-[30px] font-semibold leading-[1.1] tracking-tight">
          Create your account
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
          Give your questions a place to stay.
        </p>
      </div>

      <form onSubmit={handleSignUp} className="mt-8 border-t border-border pt-6">
        <div className="space-y-5">
          <div className="grid gap-2">
            <Label htmlFor="email" className={labelClass}>
              Email
            </Label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              className={inputClass}
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="username" className={labelClass}>
              Username
            </Label>
            <Input
              id="username"
              type="text"
              placeholder="your-username"
              className={inputClass}
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="password" className={labelClass}>
              Password
            </Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                className={cn(inputClass, "pr-11")}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-[13px] leading-relaxed text-destructive">
              {error}
            </p>
          )}

          <Button
            type="submit"
            className="h-11 w-full rounded-xl text-[14px] font-semibold"
            disabled={isLoading}
          >
            {isLoading ? "Creating account..." : "Create account"}
          </Button>

          <p className="border-t border-border pt-5 text-center text-[13px] text-muted-foreground">
            Already have an account?{" "}
            <Link href="/auth/login" className={quietLinkClass}>
              Sign in
            </Link>
          </p>
        </div>
      </form>
    </div>
  );
}
