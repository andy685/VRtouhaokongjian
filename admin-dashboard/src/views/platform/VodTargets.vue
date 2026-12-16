<template>
  <n-popover trigger="click" placement="bottom-start" width="trigger" :show-arrow="false">
    <template #trigger>
      <n-button class="targets" block>
        {{ modelValue.length ? '已选 ' + modelValue.length + ' 台点播设备' : '选择商家、店铺或设备（可多选）' }}
        <n-icon :component="ChevronDownOutline" />
      </n-button>
    </template>
    <n-tree
      :data="tree" checkable cascade check-strategy="child" expand-on-click
      :default-expanded-keys="['all']" :checked-keys="modelValue"
      @update:checked-keys="keys => emit('update:modelValue', keys.map(String))"
    />
    <small>已选 {{ modelValue.length }} 台</small>
  </n-popover>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { ChevronDownOutline } from '@vicons/ionicons5'
import { NButton, NIcon, NPopover, NTree } from 'naive-ui'
import { hosts } from './vodHosts'

defineProps<{ modelValue: string[] }>()
const emit = defineEmits<{ 'update:modelValue': [keys: string[]] }>()

const tree = computed(() => {
  const devices = hosts.value.filter(host => host.store !== '--' && host.tokenStatus === 'active')
  const merchants = [...new Set(devices.map(host => host.merchant))]
  return [{
    key: 'all', label: '全部点播设备',
    children: merchants.map(merchant => {
      const assigned = devices.filter(host => host.merchant === merchant)
      const stores = [...new Set(assigned.map(host => host.store))]
      return {
        key: merchant, label: merchant,
        children: stores.map(store => ({
          key: merchant + '/' + store, label: store,
          children: assigned.filter(host => host.store === store).map(host => ({
            key: host.serialNo, label: host.name + ' · ' + host.serialNo,
          })),
        })),
      }
    }),
  }]
})
</script>

<style scoped>
.targets :deep(.n-button__content) { width: 100%; justify-content: space-between; }
.n-tree { max-height: 220px; overflow: auto; }
small { display: block; margin-top: 6px; color: var(--text-muted); }
</style>
