'use client'

import { createContext, useContext, useMemo, useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'

import { ThetaDatabase } from '@/lib/dexie/db'
import { SidebarProvider } from '@/components/ui/sidebar'
import type { Database } from '@/lib/supabase/database.types'
import { createClient } from '@/lib/supabase/client'

interface AppContextValue {
  supabase: SupabaseClient<Database>
  db: ThetaDatabase
}

const AppContext = createContext<AppContextValue | null>(null)

export default function AppProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const [supabase] = useState(() => createClient())
  const [db] = useState(() => new ThetaDatabase())

  const value = useMemo(() => ({ supabase, db }), [db, supabase])

  return (
    <AppContext.Provider value={value}>
      <SidebarProvider className="bg-background">{children}</SidebarProvider>
    </AppContext.Provider>
  )
}

export function useApp() {
  const app = useContext(AppContext)

  if (!app) throw new Error('useApp must be used inside AppProvider')

  return app
}

export function useSupabase() {
  return useApp().supabase
}

export function useDb() {
  return useApp().db
}
