// Compatibility with https://vr.flowingcloud.com/vrexperience useFormSubmit.
export const API_ORIGIN = 'https://vr.flowingcloud.com';
export const SCENARIOS = ['大型综合商业中心','综合体验馆','网红步行街','电竞馆/酒店','科技中心/博物馆','文旅景区','文化展馆','企事业单位','教育学院'];
export function validateLead(data) {
  if (!data.name.trim()) return ['name','请输入姓名'];
  if (!data.mobileOne) return ['mobileOne','请输入手机号'];
  if (!/^1[3-9]\d{9}$/.test(data.mobileOne)) return ['mobileOne','请输入正确手机号'];
  if (!SCENARIOS.includes(data.productName)) return ['productName','请选择业务场景'];
  if (!data.budget) return ['budget','请选择预算范围'];
  return null;
}
export function buildLeadPayload(data, href) {
  const url = new URL(href);
  return {name:data.name.trim(),mobileOne:data.mobileOne,budget:data.budget,productName:data.productName,
    channel:url.searchParams.get('channel')||'',link:url.searchParams.get('uctrackid')?href:'',
    ucTrackId:url.searchParams.get('uctrackid')||'',msclkid:url.searchParams.get('msclkid')||''};
}
export async function salesRequest(path, {fetcher=fetch,data,timeout=1500}={}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(),timeout);
  try {
    const response = await fetcher(API_ORIGIN+path,{method:data?'POST':'GET',signal:controller.signal,
      ...(data?{headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})});
    if (!response.ok) throw new Error('请求失败，请稍后重试');
    const result = await response.json();
    if (String(result.status)!=='200') throw new Error(result.msg||'提交失败，请稍后重试');
    return result.data;
  } finally { clearTimeout(timer); }
}
