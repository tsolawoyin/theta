'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import type { User as SupabaseUser } from '@supabase/supabase-js'

import { useSupabase } from '@/app/provider/app-provider'
import type { UserRow } from '@/lib/supabase/types'
import User from '@/user/schema/user'

interface AuthContextValue {
  user: User | null
  supabaseUser: SupabaseUser | null
  loading: boolean
  signOut: () => Promise<void>
  refresh: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function userFromAuth(supabaseUser: SupabaseUser): User {
  const metadata = supabaseUser.user_metadata ?? {}
  const metadataUsername =
    typeof metadata.username === 'string' && metadata.username.trim()
      ? metadata.username.trim()
      : null

  return new User({
    id: supabaseUser.id,
    email: supabaseUser.email ?? '',
    username: metadataUsername ?? supabaseUser.email?.split('@')[0] ?? 'user',
  })
}

function userFromRow(row: UserRow): User {
  return new User({
    id: row.id,
    email: row.email,
    username: row.username,
  })
}

function clearPageCaches() {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
    return
  }

  const message = { type: "CLEAR_PAGE_CACHES" }
  const controller = navigator.serviceWorker.controller

  if (controller) {
    controller.postMessage(message)
    return
  }

  void navigator.serviceWorker.ready.then((registration) => {
    registration.active?.postMessage(message)
  })
}

export default function AuthProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = useSupabase()
  const [supabaseUser, setSupabaseUser] = useState<SupabaseUser | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  const loadedUserId = useRef<string | null>(null)
  const previousUserId = useRef<string | null | undefined>(undefined)
  const requestId = useRef(0)
  const mounted = useRef(true)

  const applyUser = useCallback(
    async (nextSupabaseUser: SupabaseUser | null, forceUserReload = false) => {
      if (!mounted.current) return

      setSupabaseUser(nextSupabaseUser)

      if (!nextSupabaseUser) {
        requestId.current++
        loadedUserId.current = null
        setUser(null)
        setLoading(false)
        return
      }

      // A duplicate event for an already-loaded (or loading) user must not
      // invalidate the in-flight request, otherwise `user` stays null.
      if (!forceUserReload && loadedUserId.current === nextSupabaseUser.id) {
        return
      }

      const currentRequest = ++requestId.current
      const isCurrent = () =>
        mounted.current && requestId.current === currentRequest

      setLoading(true)
      loadedUserId.current = nextSupabaseUser.id

      let nextUser: User

      try {
        const { data, error } = await supabase
          .from('users')
          .select('id, email, username')
          .eq('id', nextSupabaseUser.id)
          .maybeSingle()

        if (error) throw error

        nextUser = data
          ? userFromRow(data as UserRow)
          : userFromAuth(nextSupabaseUser)
      } catch (error) {
        console.error('Failed to load user', error)
        nextUser = userFromAuth(nextSupabaseUser)
      }

      if (!isCurrent()) return

      setUser(nextUser)
      setLoading(false)
    },
    [supabase],
  )

  const refresh = useCallback(async () => {
    const { data, error } = await supabase.auth.getUser()
    if (error) throw error

    await applyUser(data.user ?? null, true)
  }, [applyUser, supabase])

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut()
    if (error) throw error

    await applyUser(null)
  }, [applyUser, supabase])

  useEffect(() => {
    mounted.current = true

    supabase.auth
      .getUser()
      .then(({ data, error }) => {
        if (error) console.error('Failed to get auth user', error)
        void applyUser(data.user ?? null)
      })
      .catch((error) => console.error('Failed to initialize auth', error))

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      void applyUser(
        session?.user ?? null,
        event === 'SIGNED_IN' || event === 'USER_UPDATED',
      )
    })

    return () => {
      mounted.current = false
      subscription.unsubscribe()
    }
  }, [applyUser, supabase])

  useEffect(() => {
    if (loading) return

    const currentUserId = user?.id ?? null
    if (previousUserId.current === undefined) {
      previousUserId.current = currentUserId
      return
    }
    if (previousUserId.current === currentUserId) return

    previousUserId.current = currentUserId
    clearPageCaches()
  }, [loading, user?.id])

  const value = useMemo(
    () => ({
      user,
      supabaseUser,
      loading,
      signOut,
      refresh,
    }),
    [loading, refresh, signOut, supabaseUser, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const auth = useContext(AuthContext)

  if (!auth) throw new Error('useAuth must be used inside AuthProvider')

  return auth
}
