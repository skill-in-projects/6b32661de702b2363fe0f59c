import { useCallback, useEffect, useState } from 'react'
import { api } from './api.js'

// Loads one screen's data when the screen opens. Call reload() after a change is saved.
export function useLoad(path) {
  const [state, setState] = useState({ status: 'loading', data: null, error: '' })

  const reload = useCallback(() => {
    api(path)
      .then((data) => setState({ status: 'ready', data, error: '' }))
      .catch((err) => setState((prev) => ({ ...prev, status: 'error', error: err.message })))
  }, [path])

  useEffect(() => {
    reload()
  }, [reload])

  return { ...state, reload }
}
