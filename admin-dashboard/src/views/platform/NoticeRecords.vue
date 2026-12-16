<template>
  <n-space vertical size="large">
    <n-h2 style="margin:0">自动消息记录</n-h2>
    <n-alert type="info">演示数据与试发回执仅供本地验证。业务触发记录来自本浏览器。</n-alert>
    <n-space>
      <n-input v-model:value="keyword" clearable placeholder="搜索标题、业务单号或接收对象" style="width:260px" />
      <n-select v-model:value="source" style="width:160px" :options="options" />
      <n-select v-model:value="role" clearable placeholder="接收对象" style="width:140px" :options="roles" />
      <n-select v-model:value="status" clearable placeholder="回执状态" style="width:130px" :options="states" />
      <n-date-picker v-model:value="range" type="daterange" clearable />
      <n-button @click="refresh">刷新</n-button>
    </n-space>
    <n-data-table :data="filtered" :columns="columns" :pagination="{pageSize:10}" :scroll-x="1250" />
    <n-drawer :show="!!current" width="min(540px,96vw)" @update:show="selected = ''">
      <n-drawer-content v-if="current" :title="current.title" closable>
        <n-text depth="3">{{ current.source }} · {{ current.channel }} · {{ format(current.created) }}</n-text>
        <p v-if="current.cancelled">已取消</p>
        <p>业务单号 {{ current.business || '—' }}</p>
        <p>触发原因 {{ current.reason || current.title }}</p>
        <p v-for="(line,index) in current.trace" :key="index">{{ line }}</p>
        <router-link v-if="current.link" :to="current.link">查看关联业务 →</router-link>
        <p v-if="current.scheduled">计划投递 {{ format(current.scheduled) }}</p>
        <p>记录号 {{ current.id }}</p>

        <p style="white-space:pre-wrap">{{ current.body }}</p>
        <n-alert v-if="current.source !== '业务触发'" type="info">本地模拟回执。相同试发事件在一分钟内去重。</n-alert>
        <n-list bordered style="margin-top:16px">
          <n-list-item v-for="receipt in current.receipts" :key="receipt.name">
            {{ receipt.name }} · {{ receipt.status }}{{ receipt.status === '失败' ? '（模拟连接超时）' : '' }}
            <span v-if="receipt.retries">（已重试 {{ receipt.retries }} 次）</span>
            <template #suffix>
              <n-button v-if="current.source !== '业务触发' && receipt.status !== '已读'" text type="primary"
                @click="advance(receipt.name)">{{ receipt.status === '失败' ? '模拟重试' : receipt.status === '待接收' ? '模拟上线补收' : '模拟已读' }}</n-button>
            </template>
          </n-list-item>
        </n-list>
      </n-drawer-content>
    </n-drawer>
  </n-space>
</template>
<script setup lang="ts">
import { computed, h, ref } from 'vue'
import { NAlert, NButton, NDataTable, NDatePicker, NDrawer, NDrawerContent, NH2, NInput, NList, NListItem,
  NSelect, NSpace, NText, useMessage, type DataTableColumns } from 'naive-ui'
import { useDeliveries } from './useDeliveries'
import { simulateReceipt, type Delivery } from './noticeDelivery'

const { rows, refresh } = useDeliveries()
const role = ref<string | null>(null)
const status = ref<string | null>(null)
const range = ref<[number,number] | null>(null)
const roles = ['平台','商家','代理商','游戏供应商','点播系统'].map(value => ({ label: value, value }))
const states = ['待接收','已接收','已读','失败'].map(value => ({ label: value, value }))
const message = useMessage()
const keyword = ref('')
const selected = ref('')
const source = ref('全部来源')
const options = ['全部来源','业务触发','演示数据','自动消息试发'].map(value => ({ label: value, value }))
const current = computed(() => rows.value.find(row => row.id === selected.value))
const filtered = computed(() => rows.value.filter(row =>
  row.events.length && (!role.value || row.channel === role.value) &&
  (!status.value || row.receipts.some(item => item.status === status.value)) &&
  (!range.value || (row.created >= range.value[0] && row.created < range.value[1] + 86400000)) &&
  (source.value === '全部来源' || source.value === row.source) &&
  [row.title, row.id, row.business || '', ...row.receipts.map(r => r.name)].some(text => text.includes(keyword.value.trim()))
))
function format(time: number) { return new Date(time).toLocaleString('zh-CN', { hour12: false }) }
function advance(name: string) {
  try {
    simulateReceipt(selected.value, name)
    refresh()
  } catch { message.error('无法保存模拟回执') }
}
const columns: DataTableColumns<Delivery> = [
  { title: '创建时间', key: 'created', width: 180, render: row => format(row.created) },
  { title: '业务单号', key: 'business', width: 155, ellipsis: { tooltip: true } },
  { title: '来源', key: 'source', width: 130 },
  { title: '消息标题', key: 'title', ellipsis: { tooltip: true } },
  { title: '渠道 / 对象', key: 'channel', width: 140 },
  { title: '目标数', key: 'total', width: 80, render: row => row.receipts.length },
  { title: '已接收', key: 'received', width: 80, render: row => row.receipts.filter(r => ['已接收','已读'].includes(r.status)).length },
  { title: '待接收', key: 'pending', width: 80, render: row => row.receipts.filter(r => r.status === '待接收').length },
  { title: '已读', key: 'read', width: 70, render: row => row.receipts.filter(r => r.status === '已读').length },
  { title: '失败', key: 'failed', width: 65, render: row => row.receipts.filter(r => r.status === '失败').length },
  { title: '操作', key: 'actions', fixed: 'right', width: 78, render: row =>
    h(NButton, { text: true, type: 'primary', onClick: () => { selected.value = row.id } }, () => '详情') },
]
refresh()
</script>
