import { onUnmounted, ref } from 'vue'
import { deliveries } from './noticeDelivery'

export function useDeliveries() {
  const rows = ref(deliveries())
  const now = ref(Date.now())
  function refresh() {
    rows.value = deliveries()
    now.value = Date.now()
  }
  const timer = window.setInterval(() => { now.value = Date.now() }, 1000)
  window.addEventListener('storage', refresh)
  window.addEventListener('notice-change', refresh)
  onUnmounted(() => {
    clearInterval(timer)
    window.removeEventListener('storage', refresh)
    window.removeEventListener('notice-change', refresh)
  })
  return { rows, now, refresh }
}
