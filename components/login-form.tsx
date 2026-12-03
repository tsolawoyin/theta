'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import Link from 'next/link'
import { Eye, EyeOff } from 'lucide-react'

import { cn } from '@/lib/utils'
import { safeNextPath } from '@/lib/safe-next-path'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const inputClass =
  'h-11 rounded-xl border-input bg-background px-3.5 text-[14px] focus-visible:border-foreground/30 focus-visible:ring-2 focus-visible:ring-foreground/10'
const labelClass = 'text-[12px] font-medium'
const quietLinkClass =
  'font-medium text-foreground underline-offset-4 transition-colors hover:underline'

export function LoginForm({ className, ...props }: React.ComponentPropsWithoutRef<'div'>) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    const supabase = createClient()
    setIsLoading(true)
    setError(null)

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })
      if (error) throw error
      // Update this route to redirect to an authenticated route. The user already has an active session.
      const next = new URLSearchParams(window.location.search).get('next')
      router.push(safeNextPath(next, '/'))
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : 'An error occurred')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className={cn('w-full', className)} {...props}>
      <div>
        <h1 className="text-[30px] font-semibold leading-[1.1] tracking-tight">
          Sign in
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
          Continue building your question library.
        </p>
      </div>

      <form onSubmit={handleLogin} className="mt-8 border-t border-border pt-6">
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
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="password" className={labelClass}>
                Password
              </Label>
              <Link
                href="/auth/forgot-password"
                className="text-[12px] text-muted-foreground transition-colors hover:text-foreground hover:underline hover:underline-offset-4"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                className={cn(inputClass, 'pr-11')}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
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
            {isLoading ? 'Signing in...' : 'Sign in'}
          </Button>

          <p className="border-t border-border pt-5 text-center text-[13px] text-muted-foreground">
            New here?{' '}
            <Link href="/auth/sign-up" className={quietLinkClass}>
              Create an account
            </Link>
          </p>
        </div>
      </form>
    </div>
  )
}
