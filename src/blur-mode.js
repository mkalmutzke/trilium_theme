/*
 * Habits Blur Mode — one click to blur what's around the note you're writing.
 *
 * Note: a JS frontend code note with #run=frontendStartup (ships with the Habits theme).
 * While it is on, the theme CSS (body.habits-blur) blurs the note tree, tabs, note title,
 * breadcrumbs, side panel, status bar, note lists and link previews. The note text stays
 * sharp, so you can keep writing. The window / browser tab title is hidden too.
 *
 * Turn it on or off with the eye button in the breadcrumb bar or with the shortcut.
 * The setting is saved on this device only (localStorage), like a view preference.
 *
 * Options – labels on THIS note:
 *   #blurStrength=8          blur radius in px (default 8)
 *   #blurShortcut=ctrl+alt+b keyboard shortcut (default ctrl+alt+b; "none" to turn it off)
 */
const STORAGE_KEY = 'habitsTheme.blurMode'
const HIDDEN_TITLE = 'Trilium Notes'

const strength = Number(api.startNote.getLabelValue('blurStrength')) || 8
const shortcut = api.startNote.getLabelValue('blurShortcut') ?? 'ctrl+alt+b'

let enabled = false
let realTitle = document.title

function readSaved() {
    try {
        return localStorage.getItem(STORAGE_KEY) === 'on'
    } catch {
        return false
    }
}

function save() {
    try {
        localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off')
    } catch {
        // private window or storage disabled: the setting just isn't remembered
    }
}

// Trilium sets document.title whenever the active note changes, so keep it hidden while on.
const titleObserver = new MutationObserver(() => {
    if (!enabled || document.title === HIDDEN_TITLE) return
    realTitle = document.title
    document.title = HIDDEN_TITLE
})

function apply() {
    document.documentElement.style.setProperty('--habits-blur-strength', `${strength}px`)
    document.body.classList.toggle('habits-blur', enabled)
    if (enabled) {
        if (document.title !== HIDDEN_TITLE) realTitle = document.title
        document.title = HIDDEN_TITLE
        const titleElement = document.querySelector('head > title')
        if (titleElement) titleObserver.observe(titleElement, { childList: true, characterData: true, subtree: true })
    } else {
        titleObserver.disconnect()
        if (document.title === HIDDEN_TITLE) document.title = realTitle
    }
    window.dispatchEvent(new CustomEvent('habits-blur-change', { detail: { enabled } }))
}

function set(value) {
    enabled = Boolean(value)
    save()
    apply()
}

// Shared with the breadcrumb bar's eye button.
window.habitsBlur = {
    get enabled() {
        return enabled
    },
    set,
    toggle: () => set(!enabled),
}

if (shortcut && shortcut !== 'none') {
    api.bindGlobalShortcut(shortcut, () => window.habitsBlur.toggle())
}

enabled = readSaved()
apply()
