import { useEffect, useState } from 'react'
import TopBar from '../components/TopBar'
import Home from '../screens/Home/Home'
import Study from '../screens/Study/Study'
import Videos from '../screens/Videos/Videos'
import { AppProvider, useApp } from './AppState'
import ErrorBoundary from './ErrorBoundary'
import { parseRoute, type Route } from './routes'

function useRoute(): Route {
  const [route, setRoute] = useState(() => parseRoute(window.location.hash))
  useEffect(() => {
    const onChange = () => {
      setRoute(parseRoute(window.location.hash))
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}

function NotFound() {
  const { t } = useApp()
  return (
    <div className="page">
      <TopBar />
      <main className="center">
        <h1>{t.notFound}</h1>
        <a className="btn" href="#/">
          {t.home}
        </a>
      </main>
    </div>
  )
}

function Screen({ route }: { route: Route }) {
  switch (route.name) {
    case 'home':
      return <Home />
    case 'videos':
      return <Videos key={route.lang} lang={route.lang} />
    case 'study':
      return <Study key={route.materialId} materialId={route.materialId} />
    default:
      return <NotFound />
  }
}

export default function App() {
  const route = useRoute()
  return (
    <AppProvider>
      <ErrorBoundary resetKey={window.location.hash}>
        <Screen route={route} />
      </ErrorBoundary>
    </AppProvider>
  )
}
