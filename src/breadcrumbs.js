/*
 * Habits Breadcrumbs — a breadcrumb bar at the top of the note area.
 *
 * Note: a JS frontend code note with the label #widget (ships with the Habits theme).
 * The look lives in habits-dark.css (.habits-breadcrumbs); this file only builds the markup,
 * so the bar always matches the theme.
 *
 * Options – labels on THIS note:
 *   #position=top|center|bottom   where the bar goes (default: top)
 *   #maxCrumbWidth=250            max width of one crumb in px
 *   #hideHistory=true             hide the back / forward buttons
 *   #hideBorders=true             no divider line
 *   #globalDisable=true           turn the bar off everywhere
 * Label on any note:
 *   #breadcrumbsDisable           no bar on that note
 *
 * The eye button at the right end toggles Habits Blur Mode (the "Blur mode" note); it only
 * shows when that script is running.
 */
const position = api.startNote.getLabelValue('position') ?? 'top'

const TEMPLATE = `
<div class="habits-breadcrumbs">
    <div class="habits-breadcrumbs-history">
        <button type="button" class="habits-breadcrumbs-history-button bx bx-left-arrow-alt" data-direction="back" title="Go back" aria-label="Go back"></button>
        <button type="button" class="habits-breadcrumbs-history-button bx bx-right-arrow-alt" data-direction="forward" title="Go forward" aria-label="Go forward"></button>
    </div>
    <nav class="habits-breadcrumbs-trail" aria-label="Note path"></nav>
    <div class="habits-breadcrumbs-actions">
        <button type="button" class="habits-breadcrumbs-blur-button bx bx-show" hidden></button>
    </div>
</div>`

// Layout only, so the bar still works with another theme; colours come from the theme.
const BASE_CSS = `
.habits-breadcrumbs { display: flex; align-items: center; gap: 10px; min-width: 0; }
.habits-breadcrumbs-history { display: inline-flex; flex: none; gap: 4px; }
.habits-breadcrumbs-trail { display: flex; align-items: center; gap: 4px; min-width: 0; overflow-x: auto; scrollbar-width: none; }
.habits-breadcrumbs-trail::-webkit-scrollbar { display: none; }
.habits-breadcrumbs-actions { display: inline-flex; flex: none; margin-inline-start: auto; }
.habits-crumb { display: inline-flex; flex: none; min-width: 0; }
.habits-crumb a { display: inline-flex; align-items: center; gap: 6px; max-width: var(--habits-crumb-max-width, 250px); overflow: hidden; white-space: pre; text-overflow: ellipsis; }
`

const titlesOf = (path) => Promise.all(path.map(async (noteId) => (await api.getNote(noteId))?.title))

class HabitsBreadcrumbsWidget extends api.NoteContextAwareWidget {
    get position() {
        return position === 'bottom' ? 100 : position === 'top' ? 1 : 50
    }

    static get parentWidget() {
        return position === 'bottom' || position === 'top' ? 'center-pane' : 'note-detail-pane'
    }

    constructor() {
        super()
        this.titles = []
    }

    isEnabled() {
        if (!super.isEnabled()) return false
        if (api.startNote.getLabelValue('globalDisable') === 'true') return false
        return !this.note?.hasLabel('breadcrumbsDisable')
    }

    doRender() {
        this.$widget = $(TEMPLATE)
        this.$widget.addClass(`habits-breadcrumbs-${position}`)
        this.$trail = this.$widget.find('.habits-breadcrumbs-trail')
        this.$widget.on('click', '.habits-breadcrumbs-history-button', (event) => {
            if (event.currentTarget.dataset.direction === 'back') window.history.back()
            else window.history.forward()
        })
        this.$blurButton = this.$widget.find('.habits-breadcrumbs-blur-button')
        this.$blurButton.on('click', () => window.habitsBlur?.toggle())
        this.onBlurChange = () => this.updateBlurButton()
        window.addEventListener('habits-blur-change', this.onBlurChange)
        this.updateBlurButton()
        this.cssBlock(BASE_CSS)
        this.updateOptions()
        return this.$widget
    }

    async refreshWithNote() {
        await this.renderTrail()
    }

    currentPath() {
        return (this.notePath || api.getActiveContextNotePath() || '').split('/').filter(Boolean)
    }

    async renderTrail() {
        const path = this.currentPath()
        const crumbs = []
        for (let n = 0; n < path.length; n++) {
            const isRoot = n === 0 && path[0] === 'root'
            const isCurrent = n === path.length - 1
            const $link = await api.createLink(path.slice(0, n + 1).join('/'), { showNoteIcon: !isRoot, showTooltip: !isCurrent })
            $link.addClass('habits-crumb')
            // createLink puts the note icon before the <a>; move it inside so the pill holds both.
            const $icon = $link.children('.bx').first()
            if ($icon.length) {
                $link.contents().filter((_, node) => node.nodeType === Node.TEXT_NODE).remove()
                $link.find('a').prepend($icon)
            }
            if (isRoot) {
                $link.addClass('habits-crumb-root')
                $link.find('a').empty().attr({ title: 'Home', 'aria-label': 'Home' }).append($('<span class="bx bx-home-alt-2">'))
            }
            if (isCurrent) {
                $link.addClass('habits-crumb-current')
                $link.find('a').attr('aria-current', 'page')
            }
            crumbs.push($link)
            if (!isCurrent) crumbs.push($('<span class="habits-crumb-separator bx bx-chevron-right" aria-hidden="true">'))
        }
        this.titles = await titlesOf(path)
        this.$trail.empty().append(crumbs)
        // Keep the current note in view when the trail is wider than the pane.
        this.$trail.scrollLeft(this.$trail[0].scrollWidth)
    }

    async entitiesReloadedEvent({ loadResults }) {
        if (loadResults?.getAttributeRows?.().length) this.updateOptions()
        if (!this.note) return
        // Re-render when a note on the path is renamed or moved.
        const path = this.currentPath()
        const titles = await titlesOf(path)
        const changed = titles.some((title, i) => title !== this.titles[i])
            || (loadResults?.getBranchRows?.().length ?? 0) > 0
        if (changed) await this.refresh()
    }

    updateBlurButton() {
        const blur = window.habitsBlur
        this.$blurButton.prop('hidden', !blur)
        if (!blur) return
        const label = blur.enabled ? 'Turn blur mode off' : 'Turn blur mode on'
        this.$blurButton
            .toggleClass('bx-show', !blur.enabled)
            .toggleClass('bx-low-vision', blur.enabled)
            .toggleClass('active', blur.enabled)
            .attr({ title: label, 'aria-label': label, 'aria-pressed': String(blur.enabled) })
    }

    updateOptions() {
        const maxWidth = Number(api.startNote.getLabelValue('maxCrumbWidth')) || 250
        this.$widget.css('--habits-crumb-max-width', `${maxWidth}px`)
        this.$widget.find('.habits-breadcrumbs-history').toggle(api.startNote.getLabelValue('hideHistory') !== 'true')
        this.$widget.toggleClass('borderless', api.startNote.getLabelValue('hideBorders') === 'true')
    }
}

module.exports = HabitsBreadcrumbsWidget
