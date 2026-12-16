<template>
  <n-card v-if="items.length" :title="source + ' · 发送明细'" size="small" style="margin-bottom:16px">
    <n-data-table :columns="columns" :data="items" :pagination="{ pageSize: 6 }" :scroll-x="850" />
    <n-modal :show="!!detail" preset="card" style="width:min(620px,96vw)" :title="detail?.title" @update:show="id = ''">
      <template v-if="detail">
        <p>{{ detail.priority }} {{ detail.channel }} · {{ stateOf(detail, now) }}</p>
        <p>生效 {{ format(detail.scheduled || detail.created) }} · 截止 {{ detail.expires ? format(detail.expires) : '长期有效' }}</p>
        <p style="white-space:pre-wrap">{{ detail.body }}</p>
        <p>已读 {{ rate(detail) }} · 按所选对象或设备计数</p>
        <n-list bordered>
          <n-list-item v-for="receipt in detail.receipts" :key="receipt.name">
            {{ receipt.name }} · {{ receipt.status }}
            <router-link v-if="receipt.name.startsWith('PCT-')" :to="'/platform/notice/device?device=' + receipt.name">查看设备收件</router-link>
            <n-button v-if="receipt.status === '失败' && stateOf(detail,now) === '已生效'" text @click="retryReceipt(detail.id,receipt.name)">重试</n-button>
          </n-list-item>
        </n-list>
      </template>
    </n-modal>
  </n-card>
</template>
<script setup lang="ts">
import { computed,h,ref } from 'vue'
import { NButton,NCard,NDataTable,NList,NListItem,NModal,NSpace,useDialog,type DataTableColumns } from 'naive-ui'
import { cancelDelivery,retryReceipt,stateOf,type Delivery } from './noticeDelivery'
import { useDeliveries } from './useDeliveries'
const props = defineProps<{source:'人工消息'|'公告'}>()
const emit = defineEmits<{ resume: [row:Delivery,edit:boolean] }>()
const {rows,now} = useDeliveries()
const dialog = useDialog()
const items = computed(() => rows.value.filter(item => item.source === props.source))
const id = ref('')
const detail = computed(() => items.value.find(item => item.id === id.value))
const format = (time:number) => new Date(time).toLocaleString('zh-CN',{hour12:false})
function rate(item:Delivery) {
  const count = item.receipts.filter(r=>r.status==='已读').length
  return count + '/' + item.receipts.length + ' · ' + Math.round(count*100/Math.max(1,item.receipts.length)) + '%'
}
function action(label:string,click:()=>void) {
  return h(NButton,{text:true,type:'primary',onClick:click},()=>label)
}
const columns:DataTableColumns<Delivery> = [
  {title:'标题',key:'title',ellipsis:{tooltip:true}},
  {title:'生效时间',key:'scheduled',width:180,render:r=>format(r.scheduled||r.created)},
  {title:'状态',key:'status',width:100,render:r=>stateOf(r,now.value)},
  {title:'已接收',key:'received',width:78,render:r=>r.receipts.filter(item=>['已读','已接收'].includes(item.status)).length},
  {title:'已读 / 目标',key:'reads',width:135,render:rate},
  {title:'操作',key:'action',width:240,render:row=>{
    const waiting = stateOf(row,now.value)==='定时待发'
    const announcement = row.source==='公告'
    const cancel = waiting ? '取消定时' : '撤回'
    return h(NSpace,null,()=>[
      action('详情',()=>{ id.value=row.id }),
      !announcement && row.form ? action('复制发送',()=>emit('resume',row,false)) : null,
      waiting && row.form ? action('编辑',()=>emit('resume',row,true)) : null,
      waiting || (announcement && stateOf(row,now.value)==='已生效') ? action(cancel,()=>dialog.warning({
        title:cancel,content:'确认'+cancel+'「'+row.title+'」？',positiveText:'确认',negativeText:'返回',onPositiveClick:()=>cancelDelivery(row.id),
      })) : null,
    ])
  }},
]
</script>
