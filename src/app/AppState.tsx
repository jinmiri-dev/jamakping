/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { htmlLangOf, uiLangOf, type Lang } from '../engine/lang'
import { DEFAULT_SETTINGS, type Settings } from '../engine/types'
import { TEXT, type Text } from '../i18n'
import { openStore, requestPersist, type Store } from '../services/storage'

interface AppState {
  store: Store
  settings: Settings
  setSettings(patch: Partial<Settings>): void
  /** 화면 글의 말(내 말로 번역이 없으면 영어) */
  ui: Lang
  /** 화면 글 */
  t: Text
}

const Ctx = createContext<AppState | null>(null)

/** 저장소와 설정을 화면 전체에 준다. 테스트는 store 를 넘긴다. */
export function AppProvider({ store: given, children }: { store?: Store; children: ReactNode }) {
  const [store, setStore] = useState<Store | null>(given ?? null)
  const [settings, setLocal] = useState<Settings>(DEFAULT_SETTINGS)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let alive = true
    ;(async () => {
      const s = given ?? (await openStore())
      const loaded = await s.getSettings()
      if (!alive) return
      setStore(s)
      setLocal(loaded)
      setReady(true)
      if (!given) void requestPersist()
    })()
    return () => {
      alive = false
    }
  }, [given])

  const setSettings = useCallback(
    (patch: Partial<Settings>) =>
      setLocal((prev) => {
        const next = { ...prev, ...patch }
        void store?.saveSettings(next)
        return next
      }),
    [store],
  )

  const ui = uiLangOf(settings.native)
  // 화면 말을 문서에 알린다(글꼴·줄바꿈·화면 읽기)
  useEffect(() => {
    document.documentElement.lang = htmlLangOf(ui)
  }, [ui])

  if (!ready || !store) return null
  return <Ctx.Provider value={{ store, settings, setSettings, ui, t: TEXT[ui] }}>{children}</Ctx.Provider>
}

export function useApp(): AppState {
  const v = useContext(Ctx)
  if (!v) throw new Error('AppProvider 안에서만 쓴다')
  return v
}
