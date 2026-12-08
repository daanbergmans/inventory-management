import { ref, watch, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'

// Open/close state for the mobile sidebar drawer.
export function useDrawer() {
  const isOpen = ref(false)
  const route = useRoute()

  const toggle = () => {
    isOpen.value = !isOpen.value
  }

  const close = () => {
    isOpen.value = false
  }

  // Close after navigating so the user lands on content, not a covered page
  watch(() => route.fullPath, close)

  const onKeydown = (event) => {
    if (event.key === 'Escape') close()
  }

  onMounted(() => document.addEventListener('keydown', onKeydown))
  onUnmounted(() => document.removeEventListener('keydown', onKeydown))

  return { isOpen, toggle, close }
}
