/**
 * 화면 글. 번역해 둔 말은 여섯 가지이고, 내 말이 그 밖의 말이면 영어로 보여 준다(뜻은 내 말로 나온다).
 * 배울 글(자막)과 자판 이름처럼 그 말 그대로 보여야 하는 것은 여기 두지 않는다.
 */
import type { Lang } from '../engine/lang'
import type { StudyMode } from '../engine/types'
import type { PickKind } from '../content/youtubePicks'

/** 사이트 이름(자막 + 타이핑). 한국어 화면은 BRAND, 그 밖의 화면은 번역하지 않고 로마자로 보여 준다 */
export const BRAND = '자막핑'
export const BRAND_LATIN = 'Jamakping'

export const SEARCH_TAGS = ['song', 'kids', 'drama', 'movie', 'variety', 'news', 'vlog'] as const
export type SearchTag = (typeof SEARCH_TAGS)[number]

export type ErrorKind = 'noTrack' | 'quota' | 'blocked' | 'notConnected' | 'offline' | 'other'

export interface Text {
  /** 이름 옆 한 줄 소개 */
  tagline: string
  /** 한 줄을 다 쳤을 때 키캡이 내는 소리 */
  ping: string
  uiLang: string
  back: string
  home: string

  heroTitle: [string, string]
  heroLead: string
  chooseLang: string
  learnLang: string
  moreLangs: string
  fewerLangs: string
  steps: [string, string][]
  continueTitle: string
  linesOf: (done: number, total: number) => string
  footer: string

  videosTitle: (langName: string) => string
  searchPlaceholder: string
  search: string
  tabPicks: string
  tabRecent: string
  tags: Record<SearchTag, string>
  kinds: Record<PickKind, string>
  searching: string
  opening: string
  openingSlow: string
  recentEmpty: string
  noResults: string
  errors: Record<ErrorKind, string>

  modeQuestion: string
  modes: Record<StudyMode, { name: string; desc: string }>
  options: string
  optMeaning: string
  optReading: string
  optKeys: string
  optEasy: string
  optSlow: string
  start: string
  resumeFrom: (line: number) => string
  restart: string
  changeMode: string

  progress: string
  speed: string
  speedUnit: string
  accuracy: string
  typeHere: string
  listen: string
  prev: string
  next: string
  correct: string
  nextHint: string
  fixAndRetry: string
  extraTyped: string
  watchLead: string
  watchPlay: string
  watchDone: string
  starLine: string
  starOnly: (lines: number) => string
  starOnlyName: string
  starHint: string
  pickTitle: string
  pickDesc: string
  pickStart: string
  pickLead: string
  starNow: string
  followNow: string
  backToSetup: string
  pickAgain: string
  pickEnded: (lines: number) => string
  pickEndedNone: string
  starDoneTitle: string
  tapWord: string
  lookingUp: string
  noMeaning: string
  dictionary: string
  hear: string
  close: string
  nextKey: string
  keyVaries: string
  thenConvert: string
  thenConfirm: string
  thenPick: (word: string) => string
  keyboard: string
  switchToKorean: string
  sync: string
  syncEarlier: string
  syncLater: string

  resultTitle: string
  resultTime: string
  again: string
  otherVideo: string
  loading: string
  notFound: string
  retry: string
  /** 틀었는데 영상이 아직 안 나올 때(광고가 먼저 나오는 경우) */
  adWait: string
}

const ko: Text = {
  tagline: '유튜브 자막 따라 치며 배우는 외국어',
  ping: '핑!',
  uiLang: '내 언어',
  back: '뒤로',
  home: '처음으로',

  heroTitle: ['유튜브 한 줄 듣고,', '한 줄 따라 치기'],
  heroLead: '좋아하는 영상의 자막을 따라 치면서 외국어 자판과 표현을 함께 익혀요. 로그인 없이 무료이고, PC와 휴대폰에서 모두 돼요.',
  chooseLang: '어떤 언어를 배울까요?',
  learnLang: '배울 언어',
  moreLangs: '더 보기',
  fewerLangs: '접기',
  steps: [
    ['언어 고르기', '배우고 싶은 언어를 골라요.'],
    ['영상 고르기', '추천 영상에서 고르거나, 검색하거나, 링크를 붙여 넣어요.'],
    ['듣고 따라 치기', '원하는 공부법으로 자막을 한 줄씩 따라 쳐요.'],
  ],
  continueTitle: '이어서 하기',
  linesOf: (d, t) => `${d} / ${t}줄`,
  footer: '영상과 자막의 권리는 각 권리자에게 있어요.',

  videosTitle: (n) => `${n} 영상 고르기`,
  searchPlaceholder: '검색어 또는 유튜브 링크 붙여넣기',
  search: '찾기',
  tabPicks: '추천',
  tabRecent: '최근 본 영상',
  tags: { song: '노래', kids: '동요', drama: '드라마', movie: '영화', variety: '예능', news: '뉴스', vlog: '일상' },
  kinds: { kids: '동요·동화', song: '노래', quote: '명언·이야기', news: '뉴스', movie: '영화·방송', vlog: '일상' },
  searching: '찾고 있어요…',
  opening: '자막을 가져오고 있어요…',
  openingSlow: '처음 여는 영상이라 자막과 뜻을 준비하고 있어요. 30초쯤 걸리고, 긴 영상은 2~3분 걸릴 수 있어요.',
  recentEmpty: '아직 연 영상이 없어요. 추천에서 하나 골라 보세요.',
  noResults: '찾은 영상이 없어요. 다른 검색어로 찾아보세요.',
  errors: {
    noTrack: '이 영상에는 자막이 없어요. 다른 영상을 골라 주세요.',
    quota: '오늘 쓸 수 있는 양을 다 썼어요. 추천 영상과 전에 연 영상은 계속 볼 수 있어요.',
    blocked: '영상 주인이 다른 사이트에서 재생하지 못하게 막아 두었어요.',
    notConnected: '지금은 영상 자막을 가져올 수 없어요.',
    offline: '인터넷 연결을 확인해 주세요.',
    other: '잠시 문제가 생겼어요. 조금 뒤 다시 해 보세요.',
  },

  modeQuestion: '어떻게 공부할까요?',
  modes: {
    line: { name: '한 줄씩 듣고 치기', desc: '한 줄을 듣고 그 줄을 따라 쳐요. 다 치면 다음 줄이 나와요.' },
    whole: { name: '끝까지 듣고 치기', desc: '영상을 먼저 끝까지 보고, 그다음 처음부터 따라 쳐요.' },
    echo: { name: '치고 나서 다시 듣기', desc: '한 줄을 듣고 따라 친 뒤, 그 줄을 한 번 더 들어요.' },
  },
  options: '보기 설정',
  optMeaning: '뜻 보기',
  optReading: '발음 보기',
  optKeys: '누를 키 보기',
  optEasy: '띄어쓰기·문장부호·악센트 건너뛰기',
  optSlow: '천천히 듣기 (0.75배)',
  start: '시작하기',
  resumeFrom: (n) => `${n}번째 줄부터 이어서`,
  restart: '처음부터',
  changeMode: '공부법',

  progress: '진행',
  speed: '타수',
  speedUnit: '타/분',
  accuracy: '정확도',
  typeHere: '여기에 따라 쳐 보세요',
  listen: '다시 듣기',
  prev: '이전 줄',
  next: '다음 줄',
  correct: '맞았어요',
  nextHint: 'Enter를 누르면 다음 줄',
  fixAndRetry: '틀린 글자를 지우고 다시 쳐 보세요.',
  extraTyped: '글자를 더 쳤어요. 지워 주세요.',
  watchLead: '먼저 영상을 끝까지 들어 보세요. 지금 나오는 줄이 밝게 보여요.',
  watchPlay: '처음부터 듣기',
  watchDone: '다 들었어요, 이제 치기',
  starLine: '이 줄에 별표',
  starOnly: (n) => `★ 별표한 ${n}줄만 치기`,
  starOnlyName: '별표한 줄만',
  starHint: '마음에 드는 줄은 ☆ 를 눌러 두세요. 나중에 그 줄만 다시 칠 수 있어요.',
  pickTitle: '마음에 드는 줄만 치기',
  pickDesc: '시간이 없을 때는 영상을 한 번 보면서 마음에 드는 줄에 별표를 하고, 그 줄만 쳐 보세요.',
  pickStart: '영상 보며 줄 고르기',
  pickLead: '영상을 보면서 마음에 드는 줄이 나오면 아래 "지금 줄 별표"를 누르세요. 목록의 ☆ 를 눌러도 돼요.',
  starNow: '지금 줄 별표',
  followNow: '지금 나오는 줄로 가기',
  backToSetup: '공부법 고르기',
  pickAgain: '영상 다시 보며 고르기',
  pickEnded: (n) => `영상이 끝났어요. 아래 단추로 별표한 ${n}줄을 쳐 보세요.`,
  pickEndedNone: '별표한 줄이 없어요. 목록에서 줄을 누르면 다시 들을 수 있고, ☆ 를 누르면 별표돼요.',
  starDoneTitle: '별표한 줄을 다 쳤어요',
  tapWord: '낱말을 누르면 뜻이 나와요.',
  lookingUp: '뜻을 찾는 중…',
  noMeaning: '여기서는 뜻을 바로 찾지 못했어요. 사전에서 확인해 보세요.',
  dictionary: '사전에서 보기',
  hear: '듣기',
  close: '닫기',
  nextKey: '누를 키',
  keyVaries: '이 글자는 자판마다 자리가 달라요. 건너뛰기를 켜면 악센트 없이 쳐도 돼요.',
  thenConvert: '변환',
  thenConfirm: '확정',
  thenPick: (w) => `후보에서 ${w} 고르기`,
  keyboard: '자판',
  switchToKorean: '한글 자판으로 바꿔 주세요.',
  sync: '자막 시간',
  syncEarlier: '0.5초 빨리',
  syncLater: '0.5초 늦게',

  resultTitle: '끝까지 다 쳤어요',
  resultTime: '걸린 시간',
  again: '다시 치기',
  otherVideo: '다른 영상 고르기',
  loading: '연습을 준비하고 있어요…',
  notFound: '페이지를 찾을 수 없어요.',
  retry: '다시 시도',
  adWait: '영상을 기다리고 있어요. 광고가 나오면 끝난 뒤 이어서 재생돼요. 건너뛰기가 보이면 눌러도 돼요.',
}

const en: Text = {
  tagline: 'Learn languages by typing along with YouTube',
  ping: 'Ping!',
  uiLang: 'My language',
  back: 'Back',
  home: 'Home',

  heroTitle: ['Hear a line on YouTube.', 'Type it back.'],
  heroLead: 'Type along with the subtitles of videos you like and pick up the keyboard and real expressions of the language together. Free, no sign-up, on PC and phone.',
  chooseLang: 'What do you want to learn?',
  learnLang: 'Learning',
  moreLangs: 'More',
  fewerLangs: 'Show fewer',
  steps: [
    ['Pick your language', 'Meanings and menus appear in your language.'],
    ['Pick a video', 'Choose a recommended one, search, or paste a link.'],
    ['Listen and type', 'Type the subtitles line by line, the way you like to study.'],
  ],
  continueTitle: 'Continue',
  linesOf: (d, t) => `${d} / ${t} lines`,
  footer: 'Videos and subtitles belong to their owners.',

  videosTitle: (n) => `Choose a ${n} video`,
  searchPlaceholder: 'Search, or paste a YouTube link',
  search: 'Search',
  tabPicks: 'Recommended',
  tabRecent: 'Recent',
  tags: { song: 'Songs', kids: 'Kids’ songs', drama: 'Drama', movie: 'Movies', variety: 'Variety', news: 'News', vlog: 'Vlogs' },
  kinds: { kids: 'Kids’ songs & stories', song: 'Songs', quote: 'Stories', news: 'News', movie: 'Movies & TV', vlog: 'Daily life' },
  searching: 'Searching…',
  opening: 'Getting the subtitles…',
  openingSlow: 'First time for this video: getting the subtitles and meanings ready. It takes about 30 seconds, and a long video can take 2 to 3 minutes.',
  recentEmpty: 'No videos opened yet. Pick one from Recommended.',
  noResults: 'No videos found. Try another search.',
  errors: {
    noTrack: 'This video has no subtitles. Please choose another one.',
    quota: 'Today’s limit has been reached. Recommended videos and ones you opened before still work.',
    blocked: 'The owner doesn’t allow this video to play on other sites.',
    notConnected: 'Subtitles can’t be loaded right now.',
    offline: 'Please check your internet connection.',
    other: 'Something went wrong. Please try again in a moment.',
  },

  modeQuestion: 'How do you want to study?',
  modes: {
    line: { name: 'Listen, then type', desc: 'Hear one line and type it. The next line comes when you finish.' },
    whole: { name: 'Watch all, then type', desc: 'Watch the whole video first, then type it from the start.' },
    echo: { name: 'Type, then hear it again', desc: 'Hear a line, type it, and hear that line once more.' },
  },
  options: 'Display',
  optMeaning: 'Show meaning',
  optReading: 'Show pronunciation',
  optKeys: 'Show which key to press',
  optEasy: 'Skip spaces, punctuation and accents',
  optSlow: 'Slow audio (0.75×)',
  start: 'Start',
  resumeFrom: (n) => `Continue from line ${n}`,
  restart: 'Start over',
  changeMode: 'Method',

  progress: 'Progress',
  speed: 'Speed',
  speedUnit: 'keys/min',
  accuracy: 'Accuracy',
  typeHere: 'Type the line here',
  listen: 'Hear again',
  prev: 'Previous',
  next: 'Next',
  correct: 'Correct',
  nextHint: 'Press Enter for the next line',
  fixAndRetry: 'Delete the wrong letter and try again.',
  extraTyped: 'You typed extra letters. Delete them.',
  watchLead: 'Watch the video to the end first. The line being spoken lights up.',
  watchPlay: 'Play from the start',
  watchDone: 'Done watching, start typing',
  starLine: 'Star this line',
  starOnly: (n) => `★ Type starred lines only (${n})`,
  starOnlyName: 'Starred lines only',
  starHint: 'Tap ☆ on lines you like. Later you can type just those lines.',
  pickTitle: 'Type only the lines you like',
  pickDesc: 'Short on time? Watch the video once, star the lines you like, then type just those.',
  pickStart: 'Watch and pick lines',
  pickLead: 'While the video plays, press "Star this moment" when a line you like comes up. You can also tap ☆ in the list.',
  starNow: 'Star this moment',
  followNow: 'Jump to the current line',
  backToSetup: 'Study options',
  pickAgain: 'Watch again and pick',
  pickEnded: (n) => `The video has ended. Use the button below to type your ${n} starred lines.`,
  pickEndedNone: 'No lines starred yet. Tap a line in the list to hear it again, and tap ☆ to star it.',
  starDoneTitle: 'You typed all your starred lines',
  tapWord: 'Tap a word to see its meaning.',
  lookingUp: 'Looking it up…',
  noMeaning: 'No quick meaning here. Check the dictionary.',
  dictionary: 'Open dictionary',
  hear: 'Hear',
  close: 'Close',
  nextKey: 'Key',
  keyVaries: 'This letter sits on a different key on each keyboard. Turn on skipping to type it without the accent.',
  thenConvert: 'convert',
  thenConfirm: 'confirm',
  thenPick: (w) => `pick ${w} from the candidates`,
  keyboard: 'Keyboard',
  switchToKorean: 'Switch your keyboard to Korean (한글).',
  sync: 'Subtitle timing',
  syncEarlier: '0.5s earlier',
  syncLater: '0.5s later',

  resultTitle: 'You typed it all',
  resultTime: 'Time',
  again: 'Type again',
  otherVideo: 'Choose another video',
  loading: 'Getting ready…',
  notFound: 'Page not found.',
  retry: 'Try again',
  adWait: 'Waiting for the video. If an ad is playing, the video continues after it. You can tap Skip when it shows.',
}

const ja: Text = {
  tagline: 'YouTubeで学ぶ外国語タイピング',
  ping: 'ピン!',
  uiLang: '自分の言語',
  back: 'もどる',
  home: 'ホーム',

  heroTitle: ['YouTubeを一行聞いて、', '一行タイピング'],
  heroLead: '好きな動画の字幕をまねて打ちながら、その言語のキーボードと表現をいっしょに身につけます。ログイン不要・無料で、パソコンでもスマホでも使えます。',
  chooseLang: '何を学びますか？',
  learnLang: '学ぶ言語',
  moreLangs: 'もっと見る',
  fewerLangs: 'とじる',
  steps: [
    ['言語をえらぶ', '意味とメニューがあなたの言語で表示されます。'],
    ['動画をえらぶ', 'おすすめからえらぶか、検索するか、リンクを貼ります。'],
    ['聞いて打つ', '好きな学び方で、字幕を一行ずつ打ちます。'],
  ],
  continueTitle: 'つづきから',
  linesOf: (d, t) => `${d} / ${t}行`,
  footer: '動画と字幕の権利はそれぞれの権利者にあります。',

  videosTitle: (n) => `${n}の動画をえらぶ`,
  searchPlaceholder: '検索、またはYouTubeのリンクを貼る',
  search: '検索',
  tabPicks: 'おすすめ',
  tabRecent: '最近見た動画',
  tags: { song: '歌', kids: '童謡', drama: 'ドラマ', movie: '映画', variety: 'バラエティ', news: 'ニュース', vlog: '日常' },
  kinds: { kids: '童謡・童話', song: '歌', quote: 'お話', news: 'ニュース', movie: '映画・番組', vlog: '日常' },
  searching: '探しています…',
  opening: '字幕を読み込んでいます…',
  openingSlow: 'はじめて開く動画なので、字幕と意味を準備しています。30秒ほど、長い動画は2〜3分かかることがあります。',
  recentEmpty: 'まだ開いた動画がありません。おすすめからえらんでみてください。',
  noResults: '動画が見つかりませんでした。ほかの言葉で検索してください。',
  errors: {
    noTrack: 'この動画には字幕がありません。別の動画をえらんでください。',
    quota: '今日の上限に達しました。おすすめの動画と、前に開いた動画は使えます。',
    blocked: '動画の持ち主が、ほかのサイトでの再生を止めています。',
    notConnected: 'いまは字幕を読み込めません。',
    offline: 'インターネット接続を確認してください。',
    other: '問題が起きました。少ししてからもう一度ためしてください。',
  },

  modeQuestion: 'どのように学びますか？',
  modes: {
    line: { name: '一行ずつ聞いて打つ', desc: '一行聞いて、その行を打ちます。打ち終わると次の行に進みます。' },
    whole: { name: '最後まで聞いてから打つ', desc: 'まず動画を最後まで見て、それから最初から打ちます。' },
    echo: { name: '打ったあと、もう一度聞く', desc: '一行聞いて打ったあと、その行をもう一度聞きます。' },
  },
  options: '表示設定',
  optMeaning: '意味を表示',
  optReading: '発音を表示',
  optKeys: '押すキーを表示',
  optEasy: 'スペース・記号・アクセント記号をとばす',
  optSlow: 'ゆっくり聞く（0.75倍）',
  start: 'はじめる',
  resumeFrom: (n) => `${n}行目からつづける`,
  restart: '最初から',
  changeMode: '学び方',

  progress: '進み',
  speed: '速さ',
  speedUnit: '打/分',
  accuracy: '正確さ',
  typeHere: 'ここに打ってください',
  listen: 'もう一度聞く',
  prev: '前の行',
  next: '次の行',
  correct: '正解',
  nextHint: 'Enterで次の行',
  fixAndRetry: 'まちがえた文字を消して、もう一度打ってください。',
  extraTyped: '文字を多く打ちました。消してください。',
  watchLead: 'まず動画を最後まで聞いてください。いま流れている行が明るくなります。',
  watchPlay: '最初から聞く',
  watchDone: '聞き終わりました、打ちはじめる',
  starLine: 'この行に星をつける',
  starOnly: (n) => `★ 星をつけた${n}行だけ打つ`,
  starOnlyName: '星をつけた行だけ',
  starHint: '気に入った行は ☆ を押しておきましょう。あとでその行だけ打てます。',
  pickTitle: '気に入った行だけ打つ',
  pickDesc: '時間がないときは、動画を一度見ながら気に入った行に星をつけて、その行だけ打ってみましょう。',
  pickStart: '動画を見ながら行を選ぶ',
  pickLead: '動画を見ながら、気に入った行が流れたら下の「いまの行に星」を押してください。一覧の ☆ でもかまいません。',
  starNow: 'いまの行に星',
  followNow: 'いま流れている行へ',
  backToSetup: '学び方を選ぶ',
  pickAgain: 'もう一度見ながら選ぶ',
  pickEnded: (n) => `動画が終わりました。下のボタンで星をつけた${n}行を打ってみましょう。`,
  pickEndedNone: '星をつけた行がありません。一覧の行を押すともう一度聞けます。☆ を押すと星がつきます。',
  starDoneTitle: '星をつけた行を打ち終えました',
  tapWord: '単語を押すと意味が出ます。',
  lookingUp: '意味を調べています…',
  noMeaning: 'ここでは意味が見つかりませんでした。辞書で確認してください。',
  dictionary: '辞書で見る',
  hear: '聞く',
  close: '閉じる',
  nextKey: '押すキー',
  keyVaries: 'この文字はキーボードによって場所がちがいます。「とばす」をオンにするとアクセントなしで打てます。',
  thenConvert: '変換',
  thenConfirm: '確定',
  thenPick: (w) => `候補から ${w} をえらぶ`,
  keyboard: 'キーボード',
  switchToKorean: 'キーボードを韓国語（한글）に切りかえてください。',
  sync: '字幕のタイミング',
  syncEarlier: '0.5秒早く',
  syncLater: '0.5秒おそく',

  resultTitle: '最後まで打ちました',
  resultTime: 'かかった時間',
  again: 'もう一度打つ',
  otherVideo: 'ほかの動画をえらぶ',
  loading: '準備しています…',
  notFound: 'ページが見つかりません。',
  retry: 'もう一度試す',
  adWait: '動画を待っています。広告が流れているときは、終わると続きが再生されます。「スキップ」が出たら押してもかまいません。',
}

const zh: Text = {
  tagline: '跟着YouTube练外语打字',
  ping: '叮!',
  uiLang: '我的语言',
  back: '返回',
  home: '首页',

  heroTitle: ['听一句YouTube，', '跟着打一句'],
  heroLead: '跟着喜欢的视频字幕打字，同时熟悉这门语言的键盘和地道表达。不用登录，完全免费，电脑和手机都能用。',
  chooseLang: '想学什么？',
  learnLang: '学习的语言',
  moreLangs: '更多语言',
  fewerLangs: '收起',
  steps: [
    ['选择语言', '意思和菜单会用你的语言显示。'],
    ['选择视频', '从推荐里选，或者搜索，或者粘贴链接。'],
    ['边听边打', '用你喜欢的学习方式，一句一句跟着字幕打。'],
  ],
  continueTitle: '继续学习',
  linesOf: (d, t) => `${d} / ${t}句`,
  footer: '视频和字幕的权利归各权利人所有。',

  videosTitle: (n) => `选择${n}视频`,
  searchPlaceholder: '搜索，或粘贴YouTube链接',
  search: '搜索',
  tabPicks: '推荐',
  tabRecent: '最近看过',
  tags: { song: '歌曲', kids: '儿歌', drama: '电视剧', movie: '电影', variety: '综艺', news: '新闻', vlog: '日常' },
  kinds: { kids: '儿歌·童话', song: '歌曲', quote: '故事', news: '新闻', movie: '电影·节目', vlog: '日常' },
  searching: '正在搜索…',
  opening: '正在读取字幕…',
  openingSlow: '第一次打开这个视频，正在准备字幕和意思，大约需要30秒，较长的视频可能需要2到3分钟。',
  recentEmpty: '还没有打开过视频，先从推荐里选一个吧。',
  noResults: '没有找到视频，请换个关键词。',
  errors: {
    noTrack: '这个视频没有字幕，请换一个视频。',
    quota: '今天的使用量已经用完了。推荐视频和以前打开过的视频还可以继续看。',
    blocked: '视频作者不允许在其他网站播放。',
    notConnected: '现在还不能读取视频字幕。',
    offline: '请检查网络连接。',
    other: '出了点问题，请稍后再试。',
  },

  modeQuestion: '想怎么学？',
  modes: {
    line: { name: '听一句，打一句', desc: '听一句，然后跟着打这一句。打完就进入下一句。' },
    whole: { name: '全部听完再打', desc: '先把视频看到最后，再从头开始跟着打。' },
    echo: { name: '打完再听一遍', desc: '听一句，跟着打完之后，再听一遍这一句。' },
  },
  options: '显示设置',
  optMeaning: '显示意思',
  optReading: '显示发音',
  optKeys: '显示要按的键',
  optEasy: '跳过空格、标点和重音符号',
  optSlow: '慢速播放（0.75倍）',
  start: '开始',
  resumeFrom: (n) => `从第${n}句继续`,
  restart: '从头开始',
  changeMode: '学习方式',

  progress: '进度',
  speed: '速度',
  speedUnit: '键/分',
  accuracy: '正确率',
  typeHere: '在这里跟着打',
  listen: '再听一遍',
  prev: '上一句',
  next: '下一句',
  correct: '正确',
  nextHint: '按Enter进入下一句',
  fixAndRetry: '请删掉打错的字，再打一次。',
  extraTyped: '多打了字，请删掉。',
  watchLead: '先把视频听到最后。正在播放的句子会亮起来。',
  watchPlay: '从头播放',
  watchDone: '听完了，开始打字',
  starLine: '给这句加星标',
  starOnly: (n) => `★ 只打加星标的${n}句`,
  starOnlyName: '只打加星标的句子',
  starHint: '喜欢的句子可以点 ☆，之后可以只打这些句子。',
  pickTitle: '只打喜欢的句子',
  pickDesc: '没时间时，先看一遍视频，给喜欢的句子加星标，然后只打这些句子。',
  pickStart: '边看视频边选句子',
  pickLead: '看视频时，出现喜欢的句子就点下面的“给当前句加星”。也可以点列表里的 ☆。',
  starNow: '给当前句加星',
  followNow: '回到正在播放的句子',
  backToSetup: '选择学习方式',
  pickAgain: '再看一遍选句子',
  pickEnded: (n) => `视频播完了。用下面的按钮打加星标的${n}句吧。`,
  pickEndedNone: '还没有加星标的句子。点列表里的句子可以再听一遍，点 ☆ 就能加星标。',
  starDoneTitle: '加星标的句子都打完了',
  tapWord: '点单词可以看意思。',
  lookingUp: '正在查意思…',
  noMeaning: '这里没有找到意思，请在词典里查看。',
  dictionary: '查词典',
  hear: '听',
  close: '关闭',
  nextKey: '要按的键',
  keyVaries: '这个字母在不同键盘上的位置不一样。打开“跳过”就可以不带重音符号输入。',
  thenConvert: '选字',
  thenConfirm: '确认',
  thenPick: (w) => `在候选里选 ${w}`,
  keyboard: '键盘',
  switchToKorean: '请把键盘切换成韩语（한글）。',
  sync: '字幕时间',
  syncEarlier: '提前0.5秒',
  syncLater: '推后0.5秒',

  resultTitle: '全部打完了',
  resultTime: '用时',
  again: '再打一遍',
  otherVideo: '选择其他视频',
  loading: '正在准备…',
  notFound: '找不到页面。',
  retry: '重试',
  adWait: '正在等待视频。如果在播放广告，广告结束后会继续播放。出现“跳过”时可以点一下。',
}

const tw: Text = {
  tagline: '跟著YouTube練外語打字',
  ping: '叮!',
  uiLang: '我的語言',
  back: '返回',
  home: '首頁',

  heroTitle: ['聽一句YouTube，', '跟著打一句'],
  heroLead: '跟著喜歡的影片字幕打字，同時熟悉這個語言的鍵盤和道地的說法。不用登入，完全免費，電腦和手機都能用。',
  chooseLang: '想學什麼？',
  learnLang: '學習的語言',
  moreLangs: '更多語言',
  fewerLangs: '收起',
  steps: [
    ['選擇語言', '意思和選單會用你的語言顯示。'],
    ['選擇影片', '從推薦裡選，或者搜尋，或者貼上連結。'],
    ['邊聽邊打', '用你喜歡的學習方式，一句一句跟著字幕打。'],
  ],
  continueTitle: '繼續學習',
  linesOf: (d, t) => `${d} / ${t}句`,
  footer: '影片和字幕的權利屬於各權利人。',

  videosTitle: (n) => `選擇${n}影片`,
  searchPlaceholder: '搜尋，或貼上YouTube連結',
  search: '搜尋',
  tabPicks: '推薦',
  tabRecent: '最近看過',
  tags: { song: '歌曲', kids: '兒歌', drama: '戲劇', movie: '電影', variety: '綜藝', news: '新聞', vlog: '日常' },
  kinds: { kids: '兒歌·童話', song: '歌曲', quote: '故事', news: '新聞', movie: '電影·節目', vlog: '日常' },
  searching: '正在搜尋…',
  opening: '正在讀取字幕…',
  openingSlow: '第一次打開這部影片，正在準備字幕和意思，大約需要30秒，較長的影片可能需要2到3分鐘。',
  recentEmpty: '還沒有打開過影片，先從推薦裡選一部吧。',
  noResults: '找不到影片，請換個關鍵字。',
  errors: {
    noTrack: '這部影片沒有字幕，請換一部影片。',
    quota: '今天的使用量已經用完了。推薦影片和以前打開過的影片還可以繼續看。',
    blocked: '影片作者不允許在其他網站播放。',
    notConnected: '現在還不能讀取影片字幕。',
    offline: '請檢查網路連線。',
    other: '出了點問題，請稍後再試。',
  },

  modeQuestion: '想怎麼學？',
  modes: {
    line: { name: '聽一句，打一句', desc: '聽一句，然後跟著打這一句。打完就進入下一句。' },
    whole: { name: '全部聽完再打', desc: '先把影片看到最後，再從頭開始跟著打。' },
    echo: { name: '打完再聽一遍', desc: '聽一句，跟著打完之後，再聽一遍這一句。' },
  },
  options: '顯示設定',
  optMeaning: '顯示意思',
  optReading: '顯示發音',
  optKeys: '顯示要按的鍵',
  optEasy: '跳過空格、標點和重音符號',
  optSlow: '慢速播放（0.75倍）',
  start: '開始',
  resumeFrom: (n) => `從第${n}句繼續`,
  restart: '從頭開始',
  changeMode: '學習方式',

  progress: '進度',
  speed: '速度',
  speedUnit: '鍵/分',
  accuracy: '正確率',
  typeHere: '在這裡跟著打',
  listen: '再聽一遍',
  prev: '上一句',
  next: '下一句',
  correct: '正確',
  nextHint: '按Enter進入下一句',
  fixAndRetry: '請刪掉打錯的字，再打一次。',
  extraTyped: '多打了字，請刪掉。',
  watchLead: '先把影片聽到最後。正在播放的句子會亮起來。',
  watchPlay: '從頭播放',
  watchDone: '聽完了，開始打字',
  starLine: '為這句加星號',
  starOnly: (n) => `★ 只打加星號的${n}句`,
  starOnlyName: '只打加星號的句子',
  starHint: '喜歡的句子可以按 ☆，之後可以只打這些句子。',
  pickTitle: '只打喜歡的句子',
  pickDesc: '沒時間時，先看一遍影片，為喜歡的句子加星號，然後只打這些句子。',
  pickStart: '邊看影片邊選句子',
  pickLead: '看影片時，出現喜歡的句子就按下面的「為目前這句加星」。也可以按列表裡的 ☆。',
  starNow: '為目前這句加星',
  followNow: '回到正在播放的句子',
  backToSetup: '選擇學習方式',
  pickAgain: '再看一遍選句子',
  pickEnded: (n) => `影片播完了。用下面的按鈕打加星號的${n}句吧。`,
  pickEndedNone: '還沒有加星號的句子。按列表裡的句子可以再聽一遍，按 ☆ 就能加星號。',
  starDoneTitle: '加星號的句子都打完了',
  tapWord: '點單字可以看意思。',
  lookingUp: '正在查意思…',
  noMeaning: '這裡找不到意思，請在字典裡查看。',
  dictionary: '查字典',
  hear: '聽',
  close: '關閉',
  nextKey: '要按的鍵',
  keyVaries: '這個字母在不同鍵盤上的位置不一樣。打開「跳過」就可以不帶重音符號輸入。',
  thenConvert: '選字',
  thenConfirm: '確認',
  thenPick: (w) => `在候選裡選 ${w}`,
  keyboard: '鍵盤',
  switchToKorean: '請把鍵盤切換成韓語（한글）。',
  sync: '字幕時間',
  syncEarlier: '提前0.5秒',
  syncLater: '延後0.5秒',

  resultTitle: '全部打完了',
  resultTime: '用時',
  again: '再打一遍',
  otherVideo: '選擇其他影片',
  loading: '正在準備…',
  notFound: '找不到頁面。',
  retry: '重試',
  adWait: '正在等待影片。如果在播放廣告，廣告結束後會繼續播放。出現「略過」時可以按一下。',
}

const mn: Text = {
  tagline: 'YouTube-ээр гадаад хэлээр бичиж сурах',
  ping: 'Пин!',
  uiLang: 'Миний хэл',
  back: 'Буцах',
  home: 'Эхлэл',

  heroTitle: ['YouTube-ээс нэг мөр сонсоод,', 'нэг мөр дагаж бич'],
  heroLead: 'Дуртай бичлэгийнхээ хадмалыг дагаж бичингээ тухайн хэлний гар болон жинхэнэ хэллэгийг хамт сураарай. Бүртгэлгүй, үнэгүй, компьютер болон утсан дээр ажиллана.',
  chooseLang: 'Юу сурах вэ?',
  learnLang: 'Сурах хэл',
  moreLangs: 'Бусад хэл',
  fewerLangs: 'Хураах',
  steps: [
    ['Хэлээ сонгох', 'Утга болон цэс таны хэлээр гарна.'],
    ['Бичлэг сонгох', 'Санал болгосноос сонгох, хайх, эсвэл холбоос оруулна.'],
    ['Сонсоод дагаж бичих', 'Өөрт тохирох аргаар хадмалыг мөр мөрөөр бичнэ.'],
  ],
  continueTitle: 'Үргэлжлүүлэх',
  linesOf: (d, t) => `${d} / ${t} мөр`,
  footer: 'Бичлэг, хадмалын эрх тус тусын эзэмшигчид хамаарна.',

  videosTitle: (n) => `${n} бичлэг сонгох`,
  searchPlaceholder: 'Хайх, эсвэл YouTube холбоос оруулах',
  search: 'Хайх',
  tabPicks: 'Санал болгох',
  tabRecent: 'Сүүлд үзсэн',
  tags: { song: 'Дуу', kids: 'Хүүхдийн дуу', drama: 'Драма', movie: 'Кино', variety: 'Шоу', news: 'Мэдээ', vlog: 'Влог' },
  kinds: { kids: 'Хүүхдийн дуу·үлгэр', song: 'Дуу', quote: 'Түүх', news: 'Мэдээ', movie: 'Кино·нэвтрүүлэг', vlog: 'Өдөр тутам' },
  searching: 'Хайж байна…',
  opening: 'Хадмалыг уншиж байна…',
  openingSlow: 'Энэ бичлэгийг анх нээж байгаа тул хадмал, утгыг бэлдэж байна. 30 секунд орчим, урт бичлэг 2-3 минут болж магадгүй.',
  recentEmpty: 'Нээсэн бичлэг алга. Санал болгосноос нэгийг сонгоорой.',
  noResults: 'Бичлэг олдсонгүй. Өөр үгээр хайгаарай.',
  errors: {
    noTrack: 'Энэ бичлэгт хадмал байхгүй. Өөр бичлэг сонгоно уу.',
    quota: 'Өнөөдрийн хэмжээ дууссан. Санал болгосон болон өмнө нээсэн бичлэгээ үзэж болно.',
    blocked: 'Бичлэгийн эзэн өөр сайтад тоглуулахыг хориглосон.',
    notConnected: 'Одоогоор хадмалыг уншиж чадахгүй байна.',
    offline: 'Интернэт холболтоо шалгана уу.',
    other: 'Алдаа гарлаа. Түр хүлээгээд дахин оролдоно уу.',
  },

  modeQuestion: 'Яаж суралцах вэ?',
  modes: {
    line: { name: 'Мөр мөрөөр сонсоод бичих', desc: 'Нэг мөр сонсоод тэр мөрийг дагаж бичнэ. Бичиж дуусвал дараагийн мөр гарна.' },
    whole: { name: 'Эцэс хүртэл сонсоод бичих', desc: 'Эхлээд бичлэгийг дуустал үзээд, дараа нь эхнээс нь дагаж бичнэ.' },
    echo: { name: 'Бичээд дахин сонсох', desc: 'Нэг мөр сонсоод бичсэний дараа тэр мөрийг дахин нэг сонсоно.' },
  },
  options: 'Харагдах тохиргоо',
  optMeaning: 'Утга харуулах',
  optReading: 'Дуудлага харуулах',
  optKeys: 'Дарах товч харуулах',
  optEasy: 'Зай, цэг таслал, өргөлтийн тэмдгийг алгасах',
  optSlow: 'Удаан сонсох (0.75×)',
  start: 'Эхлэх',
  resumeFrom: (n) => `${n}-р мөрөөс үргэлжлүүлэх`,
  restart: 'Эхнээс нь',
  changeMode: 'Арга',

  progress: 'Явц',
  speed: 'Хурд',
  speedUnit: 'товч/мин',
  accuracy: 'Нарийвчлал',
  typeHere: 'Энд дагаж бичээрэй',
  listen: 'Дахин сонсох',
  prev: 'Өмнөх мөр',
  next: 'Дараагийн мөр',
  correct: 'Зөв',
  nextHint: 'Enter дарвал дараагийн мөр',
  fixAndRetry: 'Буруу үсгээ арилгаад дахин бичээрэй.',
  extraTyped: 'Илүү үсэг бичсэн байна. Арилгаарай.',
  watchLead: 'Эхлээд бичлэгийг дуустал сонсоорой. Одоо хэлж буй мөр тодорно.',
  watchPlay: 'Эхнээс нь сонсох',
  watchDone: 'Сонсож дууслаа, бичиж эхлэх',
  starLine: 'Энэ мөрийг одоор тэмдэглэх',
  starOnly: (n) => `★ Одтой ${n} мөрийг л бичих`,
  starOnlyName: 'Зөвхөн одтой мөр',
  starHint: 'Таалагдсан мөрөн дээр ☆ дарж тэмдэглээрэй. Дараа нь зөвхөн тэр мөрүүдийг бичиж болно.',
  pickTitle: 'Таалагдсан мөрөө л бичих',
  pickDesc: 'Цаг бага байвал бичлэгийг нэг үзэхдээ таалагдсан мөрөө одоор тэмдэглээд, зөвхөн тэдгээрийг бичээрэй.',
  pickStart: 'Үзэнгээ мөр сонгох',
  pickLead: 'Бичлэг үзэж байхдаа таалагдсан мөр гарвал доорх "Одоогийн мөрийг тэмдэглэх"-ийг дарна уу. Жагсаалтын ☆-ыг ч дарж болно.',
  starNow: 'Одоогийн мөрийг тэмдэглэх',
  followNow: 'Одоо гарч буй мөр рүү',
  backToSetup: 'Суралцах арга сонгох',
  pickAgain: 'Дахин үзэж сонгох',
  pickEnded: (n) => `Бичлэг дууслаа. Доорх товчоор одтой ${n} мөрөө бичээрэй.`,
  pickEndedNone: 'Одтой мөр алга. Жагсаалтын мөрийг дарвал дахин сонсоно, ☆ дарвал одоор тэмдэглэнэ.',
  starDoneTitle: 'Одтой мөрүүдээ бичиж дууслаа',
  tapWord: 'Үг дээр дарвал утга гарна.',
  lookingUp: 'Утгыг хайж байна…',
  noMeaning: 'Утгыг эндээс олсонгүй. Толь бичгээс харна уу.',
  dictionary: 'Толь бичгээс харах',
  hear: 'Сонсох',
  close: 'Хаах',
  nextKey: 'Дарах товч',
  keyVaries: 'Энэ үсэг гараас хамаарч өөр байрлана. «Алгасах»-ыг асаавал өргөлтгүйгээр бичиж болно.',
  thenConvert: 'хөрвүүлэх',
  thenConfirm: 'батлах',
  thenPick: (w) => `сонголтоос ${w}-г сонгох`,
  keyboard: 'Гар',
  switchToKorean: 'Гараа солонгос (한글) болгож солино уу.',
  sync: 'Хадмалын цаг',
  syncEarlier: '0.5 сек эрт',
  syncLater: '0.5 сек хожуу',

  resultTitle: 'Эцэс хүртэл бичлээ',
  resultTime: 'Зарцуулсан хугацаа',
  again: 'Дахин бичих',
  otherVideo: 'Өөр бичлэг сонгох',
  loading: 'Бэлдэж байна…',
  notFound: 'Хуудас олдсонгүй.',
  retry: 'Дахин оролдох',
  adWait: 'Бичлэгийг хүлээж байна. Зар гарч байвал дууссаны дараа үргэлжилнэ. “Алгасах” гарвал дарж болно.',
}

export const TEXT: Record<Lang, Text> = { ko, en, ja, zh, tw, mn }

/** 중계 서버 오류 코드 → 안내 종류 */
export function errorKind(code: string): ErrorKind {
  switch (code) {
    case 'NO_TRACK':
      return 'noTrack'
    case 'QUOTA_EXCEEDED':
      return 'quota'
    case 'EMBED_BLOCKED':
      return 'blocked'
    case 'NOT_CONNECTED':
    case 'NOT_CONFIGURED':
      return 'notConnected'
    case 'OFFLINE':
      return 'offline'
    default:
      return 'other'
  }
}
