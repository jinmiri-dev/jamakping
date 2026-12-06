import type { ReactNode } from 'react'
import { useApp } from '../app/AppState'
import { ALL_LANGS, autonym } from '../engine/lang'
import { BRAND, BRAND_LATIN } from '../i18n'
import Mascot from './Mascot'

/** 내 말 고르기: 한국어 먼저, 그다음 목록 순서 */
const MY_LANGS = [...ALL_LANGS].sort((a, b) => Number(b.code === 'ko') - Number(a.code === 'ko'))


/** 머리글. 왼쪽은 (뒤로)·이름, 오른쪽은 내 말 고르기(뜻을 이 말로 보여 준다). */
export default function TopBar({ back, title }: { back?: string; title?: ReactNode }) {
  const { settings, setSettings, ui, t } = useApp()
  return (
    <header className="topbar">
      <div className="wrap topbar-in">
        <div className="topbar-left">
          {back && (
            <a className="icon-btn back" href={back} aria-label={t.back}>
              ←
            </a>
          )}
          <a className="brand" href="#/">
            <Mascot className="brand-mark" />
            <span className="brand-name" translate="no">
              {ui === 'ko' ? BRAND : BRAND_LATIN}
            </span>
          </a>
          {title ?? <span className="brand-tag">{t.tagline}</span>}
        </div>
        <label className="my-lang">
          <span>{t.uiLang}</span>
          <select className="ui-lang" aria-label={t.uiLang} value={settings.native} onChange={(e) => setSettings({ native: e.target.value })}>
            {MY_LANGS.map((l) => (
              <option key={l.code} value={l.code} lang={l.bcp}>
                {autonym(l.code)}
              </option>
            ))}
          </select>
        </label>
      </div>
    </header>
  )
}
