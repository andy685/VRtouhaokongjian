import { ref } from 'vue'

export const merchantNames = ['恒然集团', '利民街商家', '党建馆集团', '华东展厅', '卓远科技']
export const merchantStoreMap: Record<string, string[]> = {
  '恒然集团': ['恒然科技园店', '恒然分部展厅'], '利民街商家': ['利民街小展厅'], '党建馆集团': ['党建馆'], '华东展厅': ['华东展厅'], '卓远科技': ['卓远萝岗区店', '卓远萧山区店', '卓远亚运城店'],
}

export interface HostDevice { id: number; serialNo: string; name: string; deviceType: string; specs: string; macAddress: string; osVersion: string; runtimeStatus: 'online' | 'offline'; isFault: boolean; merchant: string; store: string; token: string; tokenStatus: 'active' | 'none'; boundHeadsets: number[]; createdAt: string }
export const hostTypeNames = ['悬浮骑兵', '暗黑行者', '暗黑机甲', '幻影飞碟', '通用主机']
function genHosts(): HostDevice[] {
  const r: HostDevice[] = []; const specs = ['i5-12400/16GB/512GB SSD', 'i7-12700/32GB/1TB SSD', 'i9-13900/64GB/2TB SSD']
  for (let i = 1; i <= 20; i++) {
    const status = (['online', 'online', 'online', 'offline', 'fault'] as const)[i % 5]
    const m = merchantNames[i % 5]
    const stores = merchantStoreMap[m] || []
    const ss = i > 5 && stores.length > 0 ? stores[i % stores.length] : '--'
    const mac = `00:1A:2B:${String(i).padStart(3,'0').slice(0,2)}:${String(i*7).padStart(2,'0')}:${String(i*13).padStart(2,'0')}`
    r.push({
      id: i,
      serialNo: `PCT-${String(i).padStart(3,'0')}`,
      name: `主机 #${String(i).padStart(2,'0')}`,
      deviceType: hostTypeNames[i % hostTypeNames.length],
      specs: specs[i % 3],
      macAddress: mac,
      osVersion: 'Windows 11 Kiosk v2.1',
      runtimeStatus: status === 'fault' ? 'offline' : status,
      isFault: status === 'fault',
      merchant: i > 5 ? m : '--',
      store: i > 5 ? ss : '--',
      token: i > 5 ? `tk_host_${i}` : '--',
      tokenStatus: i > 5 ? 'active' : 'none',
      boundHeadsets: [],
      createdAt: '2026-03-10'
    })
  }
  return r
}
export const hosts = ref<HostDevice[]>(genHosts())
