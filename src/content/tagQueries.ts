/**
 * 태그(노래·동요·드라마 …)를 눌렀을 때 그 말로 찾을 검색어.
 * 영어·일본어·중국어·대만어·몽골어는 중계 서버가 검색어를 갖고 있어 여기 없다.
 * 여기에도 없는 말은 영어 이름을 붙여 찾는다(Dutch songs with lyrics).
 */
import { isForeign, langInfo, type AnyLang } from '../engine/lang'
import type { SearchTag } from '../i18n'

type Queries = Record<SearchTag, string>

const QUERIES: Record<string, Queries> = {
  ko: { song: '한국 노래 가사', kids: '한국 동요', drama: '한국 드라마 명장면', movie: '한국 영화 예고편', variety: '한국 예능', news: '한국 뉴스', vlog: '한국 일상 브이로그' },
  es: { song: 'canciones con letra', kids: 'canciones infantiles', drama: 'serie escena', movie: 'película tráiler', variety: 'programa de entretenimiento', news: 'noticias', vlog: 'vlog diario' },
  fr: { song: 'chanson paroles', kids: 'comptines pour enfants', drama: 'série extrait', movie: 'film bande-annonce', variety: 'émission de divertissement', news: 'journal actualités', vlog: 'vlog quotidien' },
  de: { song: 'Lied mit Text', kids: 'Kinderlieder', drama: 'Serie Szene', movie: 'Film Trailer deutsch', variety: 'Unterhaltungsshow', news: 'Nachrichten', vlog: 'Vlog Alltag' },
  it: { song: 'canzone testo', kids: 'canzoni per bambini', drama: 'serie tv scena', movie: 'film trailer italiano', variety: 'programma tv', news: 'telegiornale notizie', vlog: 'vlog quotidiano' },
  pt: { song: 'música letra', kids: 'músicas infantis', drama: 'novela cena', movie: 'filme trailer', variety: 'programa de entretenimento', news: 'notícias', vlog: 'vlog diário' },
  ru: { song: 'песня текст', kids: 'детские песни', drama: 'сериал сцена', movie: 'фильм трейлер', variety: 'шоу', news: 'новости', vlog: 'влог' },
  uk: { song: 'пісня текст', kids: 'дитячі пісні', drama: 'серіал', movie: 'фільм трейлер', variety: 'шоу', news: 'новини', vlog: 'влог' },
  vi: { song: 'bài hát lyrics', kids: 'nhạc thiếu nhi', drama: 'phim truyền hình', movie: 'phim trailer', variety: 'gameshow', news: 'tin tức', vlog: 'vlog hàng ngày' },
  th: { song: 'เพลง เนื้อเพลง', kids: 'เพลงเด็ก', drama: 'ละคร', movie: 'หนัง ตัวอย่าง', variety: 'รายการวาไรตี้', news: 'ข่าว', vlog: 'vlog ชีวิตประจำวัน' },
  id: { song: 'lagu lirik', kids: 'lagu anak', drama: 'sinetron', movie: 'film trailer', variety: 'acara hiburan', news: 'berita', vlog: 'vlog sehari-hari' },
  ms: { song: 'lagu lirik', kids: 'lagu kanak-kanak', drama: 'drama melayu', movie: 'filem trailer', variety: 'rancangan hiburan', news: 'berita', vlog: 'vlog harian' },
  ar: { song: 'أغنية كلمات', kids: 'أغاني أطفال', drama: 'مسلسل', movie: 'فيلم إعلان', variety: 'برنامج ترفيهي', news: 'أخبار', vlog: 'فلوق يومي' },
  hi: { song: 'गाना लिरिक्स', kids: 'बच्चों के गाने', drama: 'धारावाहिक', movie: 'फिल्म ट्रेलर', variety: 'कॉमेडी शो', news: 'समाचार', vlog: 'डेली व्लॉग' },
  tr: { song: 'şarkı sözleri', kids: 'çocuk şarkıları', drama: 'dizi sahne', movie: 'film fragman', variety: 'eğlence programı', news: 'haberler', vlog: 'günlük vlog' },
  nl: { song: 'liedje songtekst', kids: 'kinderliedjes', drama: 'serie scène', movie: 'film trailer nederlands', variety: 'tv programma', news: 'nieuws', vlog: 'vlog dagelijks' },
  pl: { song: 'piosenka tekst', kids: 'piosenki dla dzieci', drama: 'serial scena', movie: 'film zwiastun', variety: 'program rozrywkowy', news: 'wiadomości', vlog: 'vlog codzienny' },
}

const ENGLISH: Queries = { song: 'songs with lyrics', kids: 'children songs', drama: 'drama scene', movie: 'movie trailer', variety: 'tv show', news: 'news', vlog: 'daily vlog' }

/** 그 말의 태그 검색어. 서버가 아는 다섯 말이면 null(태그만 보내면 된다) */
export function tagQuery(lang: AnyLang, tag: SearchTag): string | null {
  if (isForeign(lang)) return null
  return QUERIES[lang]?.[tag] ?? `${langInfo(lang).en} ${ENGLISH[tag]}`
}
