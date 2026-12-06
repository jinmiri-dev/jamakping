/** 브라우저 저장. IndexedDB 가 안 되면 메모리로 돌고 persistent:false 를 알린다. 예전 판이 만든 칸(words 등)은 그대로 둔다. */
import { openDB } from 'idb'
import { detectNative, isAnyLang, type AnyLang } from '../engine/lang'
import { DEFAULT_SETTINGS, STUDY_MODES, type Material, type Progress, type Settings, type StudyMode } from '../engine/types'

const DB_NAME = 'language-grade1'
const DB_VERSION = 1
export const STORES = ['materials', 'progress', 'words', 'review', 'stats', 'saved', 'settings'] as const
export type StoreName = (typeof STORES)[number]
const KEY_PATH: Record<StoreName, string | undefined> = {
  materials: 'id', progress: 'materialId', words: 'id', review: 'id', stats: 'id', saved: 'id', settings: undefined,
}

/** 저장 방식(IndexedDB·메모리)에 관계없는 기본 동작 */
export interface Backend {
  get(name: StoreName, key: string): Promise<unknown>
  put(name: StoreName, value: unknown, key?: string): Promise<void>
  all(name: StoreName): Promise<unknown[]>
  delete(name: StoreName, key: string): Promise<void>
  clear(name: StoreName): Promise<void>
}

export interface Store {
  persistent: boolean
  getSettings(): Promise<Settings>
  saveSettings(s: Settings): Promise<void>
  getProgress(materialId: string): Promise<Progress | null>
  saveProgress(p: Progress): Promise<void>
  deleteProgress(materialId: string): Promise<void>
  /** 최근에 한 것부터 */
  listProgress(): Promise<Progress[]>
  getMaterial(id: string): Promise<Material | null>
  saveMaterial(m: Material): Promise<void>
  /** 최근에 연 것부터 */
  listMaterials(lang?: AnyLang): Promise<Material[]>
}

/** 저장된 설정에서 지금 쓰는 항목만 읽고, 없으면 기본값. 내 말을 고른 적이 없으면 브라우저 말을 따른다(예전 판의 '화면 말'도 읽는다) */
const withDefaults = (s?: Partial<Settings> & { ui?: unknown }): Settings => ({
  native: isAnyLang(s?.native) ? s.native : isAnyLang(s?.ui) ? s.ui : detectNative(typeof navigator === 'undefined' ? [] : (navigator.languages ?? [navigator.language])),
  device: s?.device ?? DEFAULT_SETTINGS.device,
  layout: s?.layout ?? {},
  mode: STUDY_MODES.includes(s?.mode as StudyMode) ? (s!.mode as StudyMode) : DEFAULT_SETTINGS.mode,
  show: {
    meaning: s?.show?.meaning ?? DEFAULT_SETTINGS.show.meaning,
    reading: s?.show?.reading ?? DEFAULT_SETTINGS.show.reading,
    keys: s?.show?.keys ?? DEFAULT_SETTINGS.show.keys,
  },
  easyGrading: s?.easyGrading ?? DEFAULT_SETTINGS.easyGrading,
  rate: s?.rate === 0.75 ? 0.75 : 1,
})

function keyOf(name: StoreName, value: unknown, key?: string): string {
  const path = KEY_PATH[name]
  return path ? String((value as Record<string, unknown>)[path]) : key!
}

function memoryBackend(): Backend {
  const maps = new Map<StoreName, Map<string, unknown>>(STORES.map((n) => [n, new Map()]))
  return {
    get: async (n, k) => maps.get(n)!.get(k),
    put: async (n, v, k) => void maps.get(n)!.set(keyOf(n, v, k), structuredClone(v)),
    all: async (n) => [...maps.get(n)!.values()],
    delete: async (n, k) => void maps.get(n)!.delete(k),
    clear: async (n) => maps.get(n)!.clear(),
  }
}

function makeStore(raw: Backend, persistent: boolean): Store {
  const all = <T>(n: StoreName) => raw.all(n) as Promise<T[]>
  return {
    persistent,
    getSettings: async () => withDefaults((await raw.get('settings', 'settings')) as (Partial<Settings> & { ui?: unknown }) | undefined),
    saveSettings: (s) => raw.put('settings', s, 'settings'),
    getProgress: async (id) => ((await raw.get('progress', id)) as Progress | undefined) ?? null,
    saveProgress: (p) => raw.put('progress', p),
    deleteProgress: (id) => raw.delete('progress', id),
    listProgress: async () => (await all<Progress>('progress')).sort((a, b) => b.updatedAt - a.updatedAt),
    getMaterial: async (id) => ((await raw.get('materials', id)) as Material | undefined) ?? null,
    saveMaterial: (m) => raw.put('materials', m),
    listMaterials: async (lang) => (await all<Material>('materials')).filter((m) => !lang || m.lang === lang).sort((a, b) => b.createdAt - a.createdAt),
  }
}

/** 저장이 안 되는 환경과 테스트용 */
export function memoryStore(): Store {
  return makeStore(memoryBackend(), false)
}

export async function openStore(): Promise<Store> {
  if (typeof indexedDB === 'undefined') return memoryStore()
  try {
    const db = await openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        for (const name of STORES) if (!db.objectStoreNames.contains(name)) db.createObjectStore(name, KEY_PATH[name] ? { keyPath: KEY_PATH[name] } : undefined)
      },
    })
    const backend: Backend = {
      get: (n, k) => db.get(n, k),
      put: async (n, v, k) => void (await (KEY_PATH[n] ? db.put(n, v) : db.put(n, v, k))),
      all: (n) => db.getAll(n),
      delete: (n, k) => db.delete(n, k),
      clear: (n) => db.clear(n),
    }
    return makeStore(backend, true)
  } catch {
    return memoryStore()
  }
}

/** 브라우저가 저장소를 함부로 지우지 않게 요청한다(Safari 7일 삭제 대비) */
export async function requestPersist(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false
  } catch {
    return false
  }
}
