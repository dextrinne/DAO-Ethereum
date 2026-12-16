import { Web3 } from 'web3'

export const networks = { localdao: 31337, hoodi: 560048 }
export const equal = (a, b) => a?.toLowerCase() === b?.toLowerCase()
export const valid = (a) => Web3.utils.isAddress(a) && !/^0x0{40}$/i.test(a)
export const positive = (n) => /^[1-9][0-9]{0,77}$/.test(n) && BigInt(n) < 2n ** 256n
export const eth = (n) => Web3.utils.fromWei(n, 'ether')
export const percent = (n, total) => (total ? Number((n * 10000n + total / 2n) / total) / 100 : 0)
export const req = (wallet, method, params = []) => wallet.request({ method, params })

// При нескольких расширениях выбираем MetaMask через EIP-6963.
let announced
window.addEventListener('eip6963:announceProvider', ({ detail }) => {
  if (detail?.info?.rdns === 'io.metamask') announced = detail.provider
})
window.dispatchEvent(new Event('eip6963:requestProvider'))
export function metamask() {
  const raw = window.ethereum
  const w = announced || raw?.providers?.find((x) => x.isMetaMask) || (raw?.isMetaMask && raw)
  if (!w) throw Error('Установите и разблокируйте расширение MetaMask, затем обновите страницу.')
  return w
}
async function json(name) {
  const res = await fetch('/chain/' + name + '.json', { cache: 'no-store' })
  if (!res.ok || !res.headers.get('Content-Type')?.includes('json'))
    throw Error(
      'Нет ' + name + '.json. Для Local выполните локальный деплой и перезапустите npm run dev.',
    )
  return res.json()
}
export async function connect(mode, w) {
  const [config, abi] = await Promise.all([json(mode), json('SimpleDAO')])
  const [account] = await req(w, 'eth_requestAccounts')
  if (!account) throw Error('Выберите аккаунт в MetaMask.')
  if (config.chainId !== networks[mode] || !valid(config.contractAddress))
    throw Error('Ошибка конфигурации сети.')
  const web3 = new Web3(w)
  const dao = new web3.eth.Contract(abi, config.contractAddress)
  const ctx = { w, mode, web3, dao, config, account, abi }
  await check(ctx)
  if ((await web3.eth.getCode(config.contractAddress)) === '0x')
    throw Error('Контракт не найден. Проверьте сеть и обновите конфигурацию.')
  return ctx
}
export async function check({ w, account, config }) {
  const [chain, acc] = await Promise.all([req(w, 'eth_chainId'), req(w, 'eth_accounts')])
  if (BigInt(chain) !== BigInt(config.chainId))
    throw Error('Неверная сеть. Выберите Chain ID ' + config.chainId + ' в MetaMask.')
  if (!equal(acc[0], account)) throw Error('Сменился аккаунт. Подключитесь снова.')
}
// Берем все показатели из одного блока. Числа Solidity остаются bigint.
export async function snapshot({ dao, web3, account }, block) {
  const read = (name, ...args) => dao.methods[name](...args).call({ from: account }, block)
  const [total, fc, pc, tc, power, balance, head] = await Promise.all([
    read('totalVotes'),
    read('getFounderCount'),
    read('proposalCount'),
    read('transferCount'),
    read('getVotes', account),
    web3.eth.getBalance(account, block),
    web3.eth.getBlock(block),
  ])
  const members = [],
    polls = [],
    transfers = []
  for (let i = 0n; i < fc; i++) {
    const address = await read('founders', i)
    members.push({ address, power: await read('getVotes', address) })
  }
  for (let id = pc - 1n; id >= 0n; id--) {
    const [p, done, voted] = await Promise.all([
      read('getProposal', id),
      read('isProposalFinished', id),
      read('hasVoted', id, account),
    ])
    const winner = done ? await read('getWinningOption', id) : null
    polls.push({ ...p, id, done, voted, winner })
  }
  for (let id = tc - 1n; id >= 0n; id--) {
    const [t, voted] = await Promise.all([
      read('transferProposals', id),
      read('hasVotedTransfer', id, account),
    ])
    transfers.push({ ...t, id, voted, approved: t.yesVotes > t.totalVotesAtStart / 2n })
  }
  return { total, members, polls, transfers, power, balance, block, time: head.timestamp }
}
export function createdID({ web3, config, abi }, logs) {
  for (const event of abi.filter((e) =>
    ['ProposalCreated', 'TransferProposed'].includes(e.name),
  )) {
    const topic = web3.eth.abi.encodeEventSignature(event)
    const log = logs.find(
      (l) => equal(l.address, config.contractAddress) && equal(l.topics[0], topic),
    )
    if (log)
      return web3.eth.abi.decodeLog(event.inputs, log.data, log.topics.slice(1)).id.toString()
  }
}
export function explain(error) {
  if (error?.code === 4001 || /denied|rejected/i.test(error?.message))
    return 'Отменено в MetaMask. Подтверждения нет.'
  const raw = [
    error?.message,
    error?.reason,
    error?.cause?.message,
    error?.cause?.reason,
    error?.cause?.innerError?.message,
    error?.data?.message,
    error?.data?.originalError?.message,
  ]
    .filter(Boolean)
    .join(' ')
  const messages = {
    'No voting power': 'У этого адреса нет права голоса в данном действии.',
    'Already voted': 'Этот аккаунт уже голосовал.',
    'Voting ended': 'Срок голосования истек.',
    'Already executed': 'Действие уже завершено.',
    'Not enough yes votes': 'Поддержки недостаточно. Нужно строго больше половины.',
    'Insufficient votes': 'У отправителя меньше голосов, чем указано.',
    'Insufficient balance': 'У отправителя уже недостаточно голосов.',
    'insufficient funds': 'Не хватает тестовых ETH на комиссию.',
    'Failed to fetch': 'Нет ответа RPC. Проверьте сеть и доступность узла.',
    4902: 'Сначала добавьте сеть вручную в MetaMask.',
  }
  for (const [k, v] of Object.entries(messages)) if (raw.includes(k)) return v
  return raw.slice(0, 320) || 'Нет ответа. Проверьте RPC и журнал MetaMask.'
}
