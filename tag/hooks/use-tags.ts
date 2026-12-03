'use client'

import { useEffect, useMemo, useState } from 'react'

import { useApp } from '@/app/provider/app-provider'
import { createBankRepository } from '@/bank/repository/bank-repository'
import type { TagRef } from '@/tag/schema/tag'

/** Loads the known tag catalog for autocomplete and suggestions. */
export function useTags() {
  const { supabase, db } = useApp()
  const repository = useMemo(
    () => createBankRepository(supabase, db),
    [supabase, db],
  )

  const [tags, setTags] = useState<TagRef[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setLoading(true)

    repository
      .listTags()
      .then((loaded) => {
        if (!active) return
        setTags(loaded)
        setError(null)
        setLoading(false)
      })
      .catch((cause) => {
        if (!active) return
        setError(cause instanceof Error ? cause.message : 'Failed to load tags')
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [repository])

  return { tags, loading, error }
}
