import { useEffect, useState } from 'react'
import { useApi } from '../api/ApiContext'
import { Icon } from './Icon'

const release = (url) => {
  if (url?.startsWith('blob:')) URL.revokeObjectURL(url)
}

// Imagem protegida: baixa o arquivo com o token e mostra por uma URL local.
// Para trocar de arquivo no mesmo lugar, use `key={fileKey}`.
export function AuthImage({ fileKey, alt }) {
  const api = useApi()
  const [src, setSrc] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let current = true
    let url = null
    api.fileUrl(fileKey).then(
      (loaded) => {
        if (!current) return release(loaded)
        url = loaded
        setSrc(loaded)
      },
      () => current && setFailed(true),
    )
    return () => {
      current = false
      release(url)
    }
  }, [api, fileKey])

  if (failed) {
    return (
      <div className="doc-img">
        <div>
          <Icon name="broken_image" />
          <p>Não foi possível carregar a imagem</p>
        </div>
      </div>
    )
  }
  return <div className="doc-img">{src ? <img src={src} alt={alt} onError={() => setFailed(true)} /> : 'Carregando…'}</div>
}
