<template>
  <n-card size="small" style="margin-bottom:16px" :title="'业务消息 · ' + unread.length + ' 条未读'">
    <template #header-extra>
      <n-space>
        <n-select v-if="device" v-model:value="selected" style="width:220px" :options="devices" />
        <n-select v-model:value="filter" :options="filters" style="width:115px" />
        <n-button :disabled="!unread.length" @click="readAll">全部已读</n-button>
      </n-space>
    </template>
    <n-list v-if="list.length">
      <n-list-item v-for="row in list" :key="row.id">
        <n-button text :type="unread.includes(row.id) ? 'primary' : 'default'" @click="open(row)">
          {{ unread.includes(row.id) ? '● ' : '' }}{{ row.title }}
        </n-button>
        <template #suffix>{{ row.priority ? row.priority + ' · ' : '' }}{{ row.source }} · {{ new Date(row.scheduled || row.created).toLocaleString() }}</template>
      </n-list-item>
    </n-list>
    <n-text v-else depth="3">暂无匹配的业务消息</n-text>
    <n-modal :show="!!detail" preset="card" style="width:min(540px,95vw)" :title="detail?.title" @update:show="id = ''">
      <p style="white-space:pre-wrap">{{ detail?.body }}</p>
      <router-link v-if="detail?.link && detail.link.startsWith('/' + route.path.split('/')[1] + '/')" :to="detail.link">查看关联业务 →</router-link>
    </n-modal>
  </n-card>
</template>
<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { NCard, NButton, NSelect, NList, NListItem, NModal, NSpace, NText } from 'naive-ui'
import { hosts } from './vodHosts'
import { useDeliveries } from './useDeliveries'
import { matches, stateOf, markReceipts, type Delivery } from './noticeDelivery'
const props = defineProps<{ role?: string }>()
const route = useRoute()
const device = !props.role
const devices = hosts.value.filter(h => h.tokenStatus === 'active').map(h => ({ label: h.store + ' · ' + h.serialNo, value: h.serialNo }))
const selected = ref(String(route.query.device || devices[0]?.value))
const role = computed(() => props.role || selected.value)
const { rows, now } = useDeliveries()
const filter = ref('全部')
const filters = ['全部','未读','公告','人工消息','自动消息'].map(value => ({ label: value, value }))
const active = computed(() => rows.value.filter(row => stateOf(row, now.value) === '已生效' &&
  row.receipts.some(receipt => matches(row, receipt, role.value) && receipt.status !== '失败')).sort((a,b) => Number(!!b.form?.pinned) - Number(!!a.form?.pinned)))
const unread = computed(() => active.value.filter(row => row.receipts.some(receipt =>
  matches(row, receipt, role.value) && receipt.status !== '已读')).map(row => row.id))
const list = computed(() => active.value.filter(row => filter.value === '全部' ||
  (filter.value === '未读' ? unread.value.includes(row.id) : filter.value === '自动消息' ? row.events.length : row.source === filter.value)))
const id = ref(String(route.query.notice || ''))
const detail = computed(() => active.value.find(row => row.id === id.value))
watch(active, items => {
  if (items.some(row => row.receipts.some(r => matches(row,r,role.value) && r.status === '待接收')))
    markReceipts(items.map(row => row.id), role.value, false)
}, { immediate: true })
function open(row: Delivery) {
  id.value = row.id
  markReceipts([row.id], role.value, true)
}
function readAll() { markReceipts(unread.value, role.value, true) }
defineExpose({ readAll })
</script>
