import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  networks,
  req,
  metamask,
  connect,
  check,
  snapshot,
  eth,
  equal,
  createdID,
  explain,
} from './chain'
import { Dashboard, Proposals, Transfers, NewPoll, Label } from './views'
import { Brand, Icon } from './icons'
import coil from './visual/coil.webp'
import './style.css'

const pages = ['Обзор', 'Голосования', 'Передачи', 'Создать']
const pause = (ms) => new Promise((r) => setTimeout(r, ms))
function App() {
  const [mode, setMode] = useState('localdao')
  const [ctx, setCtx] = useState(null),
    [data, setData] = useState(null)
  const [busy, setBusy] = useState(false),
    [info, setInfo] = useState(''),
    [error, setError] = useState('')
  const [tab, setTab] = useState(0),
    [tx, setTx] = useState(null),
    [focus, setFocus] = useState(null)
  const generation = useRef(0),
    reading = useRef(0),
    latest = useRef(null)
  const remote = mode === 'hoodi'
  function reset(msg = '') {
    generation.current++
    reading.current++
    latest.current = null
    setBusy(false)
    setCtx(null)
    setData(null)
    setInfo('')
    setError(msg)
    setFocus(null)
    setTx(null)
  }
  function go(n, id = null) {
    setFocus(id)
    setTab(n)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  async function load(c, force = false) {
    const gen = generation.current,
      number = ++reading.current
    await check(c)
    const head = BigInt(await req(c.w, 'eth_blockNumber'))
    if (!force && latest.current === head) return
    const d = await snapshot(c, head)
    if (gen === generation.current && number === reading.current) {
      latest.current = head
      setData(d)
    }
  }
  async function login() {
    const gen = generation.current
    setBusy(true)
    setError('')
    setInfo('Подключение к MetaMask...')
    try {
      const c = await connect(mode, metamask())
      if (gen !== generation.current) return
      await load(c, true)
      await check(c)
      if (gen === generation.current) {
        setCtx(c)
        setInfo('')
      }
    } catch (e) {
      if (gen === generation.current) {
        setData(null)
        setError(explain(e))
        setInfo('')
      }
    } finally {
      if (gen === generation.current) setBusy(false)
    }
  }
  useEffect(() => {
    if (!ctx) return
    const changed = () =>
      reset(
        'Сеть или аккаунт изменились. Проверьте выбор и подключитесь снова. Если была операция, проверьте ее в кошельке.',
      )
    const w = ctx.w
    for (const ev of ['chainChanged', 'accountsChanged', 'disconnect']) w.on(ev, changed)
    return () => {
      for (const ev of ['chainChanged', 'accountsChanged', 'disconnect'])
        w.removeListener(ev, changed)
    }
  }, [ctx])
  useEffect(() => {
    if (!ctx || busy) return
    let alive = true,
      timer
    async function tick() {
      try {
        await load(ctx)
      } catch (e) {
        if (alive) reset('Проверьте RPC и аккаунт. ' + explain(e))
      }
      if (alive) timer = setTimeout(tick, remote ? 9000 : 3500)
    }
    timer = setTimeout(tick, remote ? 9000 : 3500)
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [ctx, busy])
  async function switchChain() {
    setError('')
    setInfo('')
    try {
      await req(metamask(), 'wallet_switchEthereumChain', [
        { chainId: '0x' + networks[mode].toString(16) },
      ])
      setInfo('Проверьте адрес RPC в MetaMask и подключитесь.')
    } catch (e) {
      setError(explain(e) + ' Проверьте, что сеть добавлена в MetaMask.')
    }
  }
  async function refresh() {
    setBusy(true)
    setError('')
    setInfo('Читаем контракт...')
    const gen = generation.current
    try {
      await load(ctx, true)
      if (gen === generation.current) setInfo('Данные обновлены.')
    } catch (e) {
      if (gen === generation.current) reset('Проверьте RPC. ' + explain(e))
    } finally {
      if (gen === generation.current) setBusy(false)
    }
  }
  async function act(name, args, onlyTest = false) {
    if (busy) return
    const gen = generation.current
    const current = () => gen === generation.current
    window.scrollTo({ top: 0, behavior: 'instant' })
    setError('')
    setInfo('Проверяем действие без отправки...')
    setBusy(true)
    setTx(null)
    let hash,
      confirmed = false
    try {
      await check(ctx)
      const { w, config, account, dao } = ctx
      const method = dao.methods[name](...args)
      const from = account
      await method.call({ from })
      if (!current()) return
      if (onlyTest) {
        setInfo('Проверка пройдена. Транзакция не отправлена.')
        return
      }
      if (
        remote &&
        !window.confirm(
          'Hoodi. Согласовано с командой? Проверьте RPC узла B и адрес отправителя.\n' +
            from +
            '\n' +
            name +
            '(' +
            args.join(', ') +
            ')',
        )
      ) {
        setInfo('Отправка отменена.')
        return
      }
      await check(ctx)
      if (!current()) return
      setInfo('Проверьте действие и подтвердите в MetaMask.')
      hash = await req(w, 'eth_sendTransaction', [
        { from, to: config.contractAddress, data: method.encodeABI() },
      ])
      if (!current()) return
      setTx({ hash })
      setInfo('Отправлено. Ждем подтверждения...')
      let r
      for (let i = 0; i < 90 && current(); i++) {
        r = await req(w, 'eth_getTransactionReceipt', [hash])
        if (r) break
        await pause(remote ? 3000 : 1000)
      }
      if (!current()) return
      if (!r) throw Error('Подтверждение пока не получено.')
      if (BigInt(r.status) !== 1n)
        throw Error('Операция завершилась с ошибкой в блоке ' + BigInt(r.blockNumber) + '.')
      confirmed = true
      const id = createdID(ctx, r.logs)
      const gas = BigInt(r.gasUsed)
      const price = r.effectiveGasPrice != null ? BigInt(r.effectiveGasPrice) : null
      setTx({
        hash,
        block: BigInt(r.blockNumber).toString(),
        gas: String(gas),
        price: price?.toString(),
        fee: price === null ? null : eth(price * gas),
      })
      setInfo('Подтверждено. ' + name + (id !== undefined ? ' | ID ' + id : ''))
      latest.current = null
      await load(ctx, true)
      if (current() && id !== undefined) go(name === 'createProposal' ? 1 : 2, id)
      if (current()) return true
    } catch (e) {
      if (current()) {
        setInfo('')
        setError(
          (onlyTest ? 'Проверка без отправки. ' : '') +
            explain(e) +
            (hash
              ? confirmed
                ? ' Операция подтверждена. Обновите данные.'
                : ' Сверьте хеш в кошельке. Не повторяйте отправку.'
              : ''),
        )
      }
    } finally {
      if (current()) setBusy(false)
    }
  }
  // Разметка страницы. Обработчики кошелька и вызовы контракта находятся выше.
  const network = (
    <div className="network">
      <span className="network-symbol">
        <Icon name="ethereum" size={18} />
      </span>
      <select
        aria-label="Режим"
        disabled={busy}
        value={mode}
        onChange={(e) => {
          reset()
          setMode(e.target.value)
          go(0)
        }}
      >
        <option value="localdao">Local / 31337</option>
        <option value="hoodi">Hoodi / 560048</option>
      </select>
      <Icon name="down" size={16} />
    </div>
  )
  const notice = (
    <div role="status" className={info || tx || error ? 'notice' : ''}>
      {info}
      {error && <span className="error">{error}</span>}
      {tx && (
        <details open>
          <summary>Хеш и комиссия</summary>
          <code>
            {remote ? (
              <a
                target="_blank"
                rel="noreferrer"
                href={'https://hoodi.etherscan.io/tx/' + tx.hash}
              >
                {tx.hash}
              </a>
            ) : (
              tx.hash
            )}
          </code>
          {tx.block && (
            <div>
              Блок {tx.block} | gasUsed {tx.gas}
              {tx.price && ' | ' + tx.price + ' wei за газ | ' + tx.fee + ' ETH'}
            </div>
          )}
        </details>
      )}
    </div>
  )
  if (!ctx || !data)
    return (
      <main className="login">
        <div className="brand-stage">
          <Brand />
          <img className="sculpture" src={coil} alt="" />
        </div>
        <div className="intro">
          {network}
          <section>
            <div className="intro-kicker">
              <span className="round purple">
                <Icon name="ethereum" size={21} />
              </span>{' '}
              Ethereum / {remote ? 'Hoodi' : 'Hardhat'}
            </div>
            <h1>
              Голосование
              <br />
              учредителей
            </h1>
            <p>

            </p>
            <div className="row">
              <button disabled={busy} onClick={login}>
                <Icon name="wallet" />
                Подключить MetaMask
              </button>
              <button className="alt" disabled={busy} onClick={switchChain}>
                <Icon name="transfer" size={18} />
                Переключить сеть
              </button>
            </div>
            {notice}
          </section>
          <footer>
          </footer>
        </div>
      </main>
    )
  const alias = ctx.config.participants.find(
    (p) => p.address.toLowerCase() === ctx.account.toLowerCase(),
  )?.name
  const shownBalance = eth(data.balance).replace(/(\.\d{6}).*/, '$1')
  return (
    <div className="shell">
      <header className="sidebar">
        <Brand />
        <nav>
          {pages.map((t, i) => (
            <button
              key={t}
              aria-current={tab === i ? 'page' : undefined}
              onClick={() => go(i)}
              disabled={busy}
            >
              <Icon name={['grid', 'poll', 'transfer', 'add'][i]} />
              {t}
            </button>
          ))}
        </nav>
        <div className="weight">
          <img src={coil} alt="" />
          <span>Мой вес</span>
          <strong>{String(data.power)}</strong>
        </div>
        <button
          className="signout"
          aria-label="Отключить"
          title="Отключить"
          disabled={busy}
          onClick={() => {
            reset()
            go(0)
          }}
        >
          <Icon name="exit" />
          <span>Отключить</span>
        </button>
      </header>
      <main className="stage">
        {notice}
        <fieldset disabled={busy}>
          {React.createElement([Dashboard, Proposals, Transfers, NewPoll][tab], {
            ctx,
            data,
            act,
            go,
            focus,
          })}
        </fieldset>
      </main>
      <aside className="account">
        <div className="account-head">
          {network}
          <div className="avatar" title={ctx.account} aria-hidden="true">
            {alias || ctx.account.slice(2, 4)}
          </div>
        </div>
        <div className="balance">
          <span>Баланс</span>
          <div title={eth(data.balance)}>
            <strong>{shownBalance}</strong> <b>ETH</b>
          </div>
        </div>
        <div className="rpc">
          <span className="online">RPC доступен</span>
          <span>Блок {String(data.block)}</span>
        </div>
        <footer className="addresses">
          <div className="address">
            <span className="round lime">
              <Icon name="wallet" />
            </span>
            <div>
              <b>
                Аккаунт <Label ctx={ctx} address={ctx.account} />
              </b>
              <code>{ctx.account}</code>
            </div>
          </div>
          <div className="address">
            <span className="round purple">
              <Icon name="contract" />
            </span>
            <div>
              <b>Контракт</b>
              <code>
                {remote ? (
                  <a
                    href={
                      'https://hoodi.etherscan.io/address/' + ctx.config.contractAddress + '#code'
                    }
                    target="_blank"
                    rel="noreferrer"
                  >
                    {ctx.config.contractAddress}
                  </a>
                ) : (
                  ctx.config.contractAddress
                )}
              </code>
            </div>
          </div>
        </footer>
        <button
          disabled={busy}
          onClick={refresh}
          aria-label="Обновить"
          title="Обновить"
          className="refresh alt"
        >
          <Icon name="refresh" size={18} />
          <span>Обновить</span>
        </button>
      </aside>
    </div>
  )
}
createRoot(document.getElementById('root')).render(<App />)
