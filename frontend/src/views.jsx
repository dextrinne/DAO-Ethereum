import React, { useEffect, useState } from 'react'
import { equal, positive, valid, percent } from './chain'
import { Icon } from './icons'

function Heading({ children, icon, go }) {
  return (
    <div className="page-title">
      <h1>
        <span className="round purple">
          <Icon name={icon} size={24} />
        </span>
        {children}
      </h1>
      {go && (
        <button className="create" onClick={() => go(3)}>
          <Icon name="plus" size={18} />
          Создать голосование
        </button>
      )}
    </div>
  )
}
function Help({ children }) {
  return (
    <div className="hint">
      <Icon name="info" size={16} />
      <p>{children}</p>
    </div>
  )
}

export function Label({ ctx, address }) {
  return ctx.config.participants.find((p) => equal(p.address, address))?.name || ''
}
const share = (n, all) => percent(n, all).toLocaleString('ru-RU') + '%'
function Meter({ value, total }) {
  return (
    <div className="track">
      <div style={{ width: percent(value, total) + '%' }} />
    </div>
  )
}
export function Dashboard({ ctx, data, go }) {
  const { members, total, polls } = data
  const active = polls.filter((p) => !p.done).length
  return (
    <>
      <Heading icon="grid" go={go}>
        Обзор DAO
      </Heading>
      <div className="metrics">
        {[
          [total, 'Всего голосов'],
          [members.length, 'В реестре'],
          [members.filter((x) => x.power > 0n).length, 'С голосами'],
          [active, 'Идет сейчас'],
          [polls.length - active, 'Завершено'],
        ].map(([n, s]) => (
          <div key={s}>
            <b>{String(n)}</b>
            {s}
          </div>
        ))}
      </div>
      <section className="panel registry">
        <h2>Учредители</h2>
        {members.map((m) => (
          <div className="member" key={m.address}>
            <b className="badge">
              <Label ctx={ctx} address={m.address} />
            </b>
            <code>
              {m.address}
              {equal(m.address, ctx.account) && ' (вы)'}
            </code>
            <strong>{String(m.power)}</strong>
            <div>
              <span>{share(m.power, total)}</span>
              <Meter value={m.power} total={total} />
            </div>
          </div>
        ))}
        <p>
          Адрес нового учредителя появится после выполнения первой передачи на него. Запись
          остается в реестре и при нулевом весе.
        </p>
        <button className="alt" onClick={() => go(2)}>
          К передачам
        </button>
      </section>
      <section className="panel recent">
        <div className="pair">
          <h2>Последние голосования</h2>
          <button className="alt" onClick={() => go(1)}>
            Все голосования
          </button>
        </div>
        {!polls.length && (
          <p>Пока пусто. Создайте первое голосование с двумя или более вариантами.</p>
        )}
        {polls.slice(0, 3).map((p) => (
          <button className="item" key={String(p.id)} onClick={() => go(1, String(p.id))}>
            #{String(p.id)} &nbsp; {p.description}{' '}
            <span className={p.done ? 'tag done' : 'tag'}>{p.done ? 'Завершено' : 'Идет'}</span>
          </button>
        ))}
      </section>
    </>
  )
}
export function NewPoll({ data, act }) {
  const [title, T] = useState(''),
    [opts, O] = useState(['', '']),
    [seconds, S] = useState('3600')
  const error = !data.power
    ? 'Для создания нужны голоса.'
    : !title.trim()
      ? 'Введите вопрос.'
      : opts.some((s) => !s.trim())
        ? 'Заполните все варианты.'
        : !positive(seconds)
          ? 'Срок должен быть целым числом больше нуля.'
          : ''
  return (
    <>
      <Heading icon="add">Новое голосование</Heading>
      <section className="panel form">
        <label>
          Вопрос
          <input
            value={title}
            onChange={(e) => T(e.target.value)}
            placeholder="Что делаем первым?"
          />
        </label>
        {opts.map((x, i) => (
          <div className="row answer" key={i}>
            <label>
              Вариант {i}
              <input
                value={x}
                onChange={(e) => O(opts.map((o, j) => (j === i ? e.target.value : o)))}
              />
            </label>
            {opts.length > 2 && (
              <button className="alt" onClick={() => O(opts.filter((_, j) => i !== j))}>
                <Icon name="remove" size={15} /> Убрать {i}
              </button>
            )}
          </div>
        ))}
        <button className="alt" onClick={() => O([...opts, ''])}>
          <Icon name="plus" size={17} />
          Добавить вариант
        </button>
        <label>
          Срок в секундах
          <input inputMode="numeric" value={seconds} onChange={(e) => S(e.target.value)} />
        </label>
        <Help>
          {error ||
            'Вес участников фиксируется в момент создания. После отправки правки невозможны.'}
        </Help>
        <button
          disabled={!!error}
          onClick={() =>
            act('createProposal', [title.trim(), opts.map((x) => x.trim()), BigInt(seconds)])
          }
        >
          Опубликовать вопрос
        </button>
      </section>
    </>
  )
}
function Deadline({ p, data }) {
  const [now, N] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => N(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  if (p.deadline > 8640000000000n) return <p>Срок в секундах с 1970 года {String(p.deadline)}</p>
  const end = Number(p.deadline) * 1000
  const wait = Math.ceil((end - now) / 1000)
  return (
    <div className="meta">
      <span>
        <Icon name="calendar" size={16} />
        Срок до {new Date(end).toLocaleString('ru-RU')}
      </span>
      {!p.done && (
        <span>
          <Icon name="time" size={16} />
          {wait > 0 ? 'около ' + wait + ' с' : 'ждем блок'}
        </span>
      )}
      <span>
        <Icon name="users" size={16} />
        Выбор сделали {String(p.votedCount)}/{String(p.totalVotersAtStart)}
      </span>
      {p.voted && (
        <span>
          <Icon name="check" size={16} />
          Вы уже голосовали.
        </span>
      )}
    </div>
  )
}
export function Proposals({ data, act, go, focus }) {
  const [filter, F] = useState(0),
    [asc, A] = useState(false)
  const list = data.polls.filter((p) => !filter || p.done === (filter === 2))
  if (asc) list.reverse()
  if (focus !== null)
    list.sort((a, b) => Number(String(b.id) === focus) - Number(String(a.id) === focus))
  return (
    <>
      <Heading icon="poll" go={go}>
        Голосования
      </Heading>
      <div className="filters">
        <div className="tabs">
          {['Все', 'Активные', 'Завершенные'].map((s, i) => (
            <button
              key={i}
              aria-pressed={filter === i}
              onClick={() => {
                go(1)
                F(i)
              }}
            >
              {s}
            </button>
          ))}
        </div>
        <button
          className="sort"
          onClick={() => {
            go(1)
            A(!asc)
          }}
        >
          <Icon name="sort" size={18} />
          {asc ? 'Сначала старые' : 'Сначала новые'}
        </button>
      </div>
      {!list.length && (
        <div className="empty">
          <Icon name="poll" size={34} />
          <p>По этому фильтру голосований нет.</p>
        </div>
      )}
      {list.map((p) => {
        const sum = p.voteCounts.reduce((a, b) => a + b, 0n)
        return (
          <section className="panel proposal" key={String(p.id)}>
            <div className="pair">
              <small>Вопрос #{String(p.id)}</small>
              <span className={p.done ? 'tag done' : 'tag'}>{p.done ? 'Завершено' : 'Идет'}</span>
            </div>
            <h2>{p.description}</h2>
            <Deadline p={p} data={data} />
            {p.options.map((x, i) => (
              <div
                className={p.done && sum && p.winner === BigInt(i) ? 'option winner' : 'option'}
                key={i}
              >
                <div className="grow">
                  <div className="pair">
                    <b>
                      <span className="index">{i}</span>
                      <span>{x}</span>
                    </b>
                    <strong>
                      {String(p.voteCounts[i])} <span>{share(p.voteCounts[i], sum)}</span>
                    </strong>
                  </div>
                  <Meter value={p.voteCounts[i]} total={sum} />
                </div>
                <button disabled={p.voted || p.done} onClick={() => act('vote', [p.id, i])}>
                  Выбрать {i}
                </button>
              </div>
            ))}
            <p className="explain">
              Доли рассчитаны от поданных голосов. При равенстве выигрывает первый из лидеров.
            </p>
            {p.done && (
              <h3 className="result">
                <Icon name={sum ? 'trophy' : 'info'} />
                {sum === 0n
                  ? 'Голосов нет. Контракт вернул индекс 0 без поддержки.'
                  : 'Победитель ' + String(p.winner) + ' - ' + p.options[Number(p.winner)]}
              </h3>
            )}
            <div className="row checks">
              <button className="alt" onClick={() => act('vote', [p.id, 0], true)}>
                <Icon name="verify" size={17} />
                Проверить голос за 0
              </button>
              {p.done && !p.executed && (
                <button onClick={() => act('finalizeProposal', [p.id])}>Зафиксировать итог</button>
              )}
            </div>
            <Help>
              Проверка не требует подписи. Фиксация итога после срока необязательна и расходует
              газ.
            </Help>
          </section>
        )
      })}
    </>
  )
}
export function Transfers({ ctx, data, act, focus }) {
  const [from, F] = useState(ctx.account),
    [to, T] = useState(''),
    [amount, M] = useState('')
  const power = data.members.find((m) => equal(m.address, from))?.power || 0n
  const error = !data.power
    ? 'Для создания нужны голоса.'
    : !valid(from) || !valid(to)
      ? 'Введите два ненулевых адреса Ethereum.'
      : equal(from, to)
        ? 'Адреса должны отличаться.'
        : !positive(amount)
          ? 'Укажите целое число больше нуля.'
          : BigInt(amount) > power
            ? 'У отправителя недостаточно голосов.'
            : ''
  const list = [...data.transfers]
  if (focus !== null)
    list.sort((a, b) => Number(String(b.id) === focus) - Number(String(a.id) === focus))
  return (
    <>
      <Heading icon="transfer">Передачи голосов</Heading>
      <section className="panel form">
        <h2>Новый запрос</h2>
        <label>
          От кого
          <input value={from} onChange={(e) => F(e.target.value.trim())} />
        </label>
        <label>
          Кому
          <input value={to} placeholder="0x..." onChange={(e) => T(e.target.value.trim())} />
        </label>
        <div className="row">
          {ctx.config.participants.map((p) => (
            <button className="alt" key={p.name} onClick={() => T(p.address)}>
              Кому {p.name}
            </button>
          ))}
        </div>
        <label>
          Количество голосов
          <input inputMode="numeric" value={amount} onChange={(e) => M(e.target.value)} />
        </label>
        <Help>
          {error || 'Будет создан запрос. Для передачи нужно одобрение и отдельное выполнение.'}
        </Help>
        <button
          disabled={!!error}
          onClick={async () => {
            if (await act('proposeTransferVotes', [from, to, BigInt(amount)])) {
              M('')
              T('')
            }
          }}
        >
          <Icon name="transfer" size={18} />
          Предложить передачу
        </button>
      </section>
      {!list.length && <p>Запросов пока нет.</p>}
      {list.map((t) => (
        <section className="panel transfer" key={String(t.id)}>
          <div className="pair">
            <small>Передача #{String(t.id)}</small>
            <span className={t.executed ? 'tag done' : 'tag'}>
              {t.executed ? 'Выполнена' : t.approved ? 'Одобрена' : 'Сбор голосов'}
            </span>
          </div>
          <h2>Передать {String(t.amount)} голосов</h2>
          <div>
            От{' '}
            <b>
              <Label ctx={ctx} address={t.from} />
            </b>{' '}
            <code>{t.from}</code>
          </div>
          <div>
            Кому{' '}
            <b>
              <Label ctx={ctx} address={t.to} />
            </b>{' '}
            <code>{t.to}</code>
          </div>
          <h3>
            За {String(t.yesVotes)}/{String(t.totalVotesAtStart)} |{' '}
            {share(t.yesVotes, t.totalVotesAtStart)}
          </h3>
          <Meter value={t.yesVotes} total={t.totalVotesAtStart} />
          <p>
            Порог от {String(t.totalVotesAtStart / 2n + 1n)} голосов.{' '}
            {t.voted ? 'Вы уже голосовали. ' : ''}Отдельного счетчика голосов против нет.
          </p>
          {!t.executed && (
            <div className="row checks">
              <button disabled={t.voted} onClick={() => act('voteForTransfer', [t.id, true])}>
                За
              </button>
              <button
                className="alt"
                disabled={t.voted}
                onClick={() => act('voteForTransfer', [t.id, false])}
              >
                Против
              </button>
              <button className="alt" onClick={() => act('executeTransfer', [t.id], true)}>
                Проверить выполнение
              </button>
              <button disabled={!t.approved} onClick={() => act('executeTransfer', [t.id])}>
                Выполнить
              </button>
            </div>
          )}
        </section>
      ))}
    </>
  )
}
