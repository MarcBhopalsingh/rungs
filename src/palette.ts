const PALETTE_KEY = 'rungs:palette'
const picker = document.querySelector<HTMLSelectElement>('.palette')!

function apply(palette: string) {
  document.documentElement.dataset.palette = palette
  picker.value = palette
}

apply(localStorage.getItem(PALETTE_KEY) ?? picker.value)

picker.addEventListener('change', () => {
  apply(picker.value)
  localStorage.setItem(PALETTE_KEY, picker.value)
})
