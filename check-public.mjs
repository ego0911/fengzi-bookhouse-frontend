// Node.js 20+. Read only. Never send cookies or access tokens.
import { isDeepStrictEqual } from 'node:util'

const production = 'https://new.elyumeden.cv'
function origin(value) {
  const u = new URL(value)
  if (u.username || u.password || u.pathname !== '/' || u.search || u.hash)
    throw Error('请输入站点根地址，无需账号、密码、参数或子路径')
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname)
  if (u.protocol !== 'https:' && !(local && u.protocol === 'http:'))
    throw Error('测试地址仅支持 HTTPS 或本机 HTTP')
  return u.origin
}

async function read(base, path) {
  const response = await fetch(base + path, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    redirect: 'error',
    credentials: 'omit',
    signal: AbortSignal.timeout(15000),
  })
  if (!response.ok) throw Error(path + ' HTTP ' + response.status)
  const result = await response.json()
  if (result?.success !== true || !('data' in result))
    throw Error(path + ' 未返回预期的 New API 数据')
  return result.data
}

async function inspect(base) {
  const s = await read(base, '/api/status')
  const content = await read(base, '/api/home_page_content')
  if (typeof content !== 'string' && content !== null) throw Error('无法判断首页设置')
  const nav = typeof s.HeaderNavModules === 'string'
    ? JSON.parse(s.HeaderNavModules)
    : s.HeaderNavModules
  const fields = {
    version: s.version,
    system_name: s.system_name,
    quota_display_type: s.quota_display_type,
    display_in_currency: s.display_in_currency,
    quota_per_unit: Number(s.quota_per_unit),
    usd_exchange_rate: Number(s.usd_exchange_rate),
    price: Number(s.price),
    custom_currency_symbol: s.custom_currency_symbol,
    custom_currency_exchange_rate: Number(s.custom_currency_exchange_rate),
    register_enabled: s.register_enabled,
    email_verification: s.email_verification,
    HeaderNavModules: nav,
    api_info_enabled: s.api_info_enabled,
    api_info_urls: (s.api_info ?? []).map(item => item.url),
  }
  for (const [key, value] of Object.entries(fields)) {
    if (value == null || (typeof value === 'number' && !Number.isFinite(value)))
      throw Error('未能读取配置字段 ' + key)
  }
  if (s.quota_per_unit <= 0 || (s.quota_display_type === 'CNY' && s.usd_exchange_rate <= 0))
    throw Error('额度单位或换算值无效')
  return {
    fields,
    hasHome: Boolean(content?.trim()),
    calico: /\/bookhouse-calico-v3\.svg(?:[?#]|$)/.test(String(s.logo)),
  }
}

try {
  if (process.argv.length !== 3)
    throw Error('用法  node check-public.mjs https://测试站域名')
  const target = origin(process.argv[2])
  if (target === production) throw Error('请输入独立测试站根地址，避免与原站自身比较')
  const before = await inspect(production)
  const after = await inspect(target)
  const changed = Object.keys(before.fields).filter(
    key => !isDeepStrictEqual(before.fields[key], after.fields[key])
  )
  console.log('原站版本', before.fields.version, '测试站版本', after.fields.version)
  console.log('原站自定义首页', before.hasHome ? '已配置' : '空')
  console.log('测试站自定义首页', after.hasHome ? '已配置，会优先显示原内容' : '空，可显示内置书屋')
  console.log('测试站三花书标路径', after.calico ? '已配置' : '请核对站点徽标')
  console.log('已比较公开字段', Object.keys(before.fields).length, '差异数量', changed.length)
  for (const key of changed) console.log('请核对', key)
  console.log('此结果不包括渠道、个人分组、价格明细、实际扣费或任何需要登录的接口。')
  if (changed.length || after.hasHome || before.fields.version !== 'v1.0.0-rc.52') process.exitCode = 2
} catch (error) {
  console.error('检查未完成', error.message)
  process.exitCode = 1
}
