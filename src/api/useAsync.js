import { useCallback, useEffect, useState } from 'react'

// Roda `fn` ao montar e quando `deps` mudam. `reload()` repete a chamada (botão "Tentar de novo").
export function useAsync(fn, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true })
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let current = true
    fn().then(
      (data) => current && setState({ data, error: null, loading: false }),
      (error) => current && setState({ data: null, error, loading: false }),
    )
    return () => {
      current = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick])

  const reload = useCallback(() => {
    setState((previous) => ({ ...previous, loading: true }))
    setTick((n) => n + 1)
  }, [])
  return { ...state, reload }
}
