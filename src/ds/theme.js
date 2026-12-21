// Tema claro e escuro, com a mesma chave e o mesmo atributo do design system.
const KEY = 'bj-tema'

export function getTheme() {
  return document.documentElement.dataset.tema === 'escuro' ? 'escuro' : 'claro'
}

export function setTheme(theme) {
  document.documentElement.dataset.tema = theme
  try {
    localStorage.setItem(KEY, theme)
  } catch {
    // Navegação privada pode recusar o localStorage; o tema vale só nesta aba.
  }
}

export function toggleTheme() {
  const next = getTheme() === 'escuro' ? 'claro' : 'escuro'
  setTheme(next)
  return next
}
