// Копируем только файлы, необходимые браузеру. Ключи и .env здесь не нужны.
import { readFileSync, mkdirSync, writeFileSync, existsSync, rmSync } from 'node:fs'
mkdirSync('public/chain', { recursive: true })
for (const name of ['SimpleDAO', 'hoodi', 'localdao']) {
  const source = '../' + (name === 'SimpleDAO' ? 'abi' : 'deployments') + '/' + name + '.json'
  const out = 'public/chain/' + name + '.json'
  if (name === 'localdao' && !existsSync(source)) {
    rmSync(out, { force: true })
    console.log(
      'Локальной установки пока нет. Для режима Local запустите deploy.js и перезапустите Vite.',
    )
    continue
  }
  const data = JSON.parse(readFileSync(source, 'utf8'))
  if (
    name === 'SimpleDAO'
      ? !Array.isArray(data)
      : data.network !== name || data.chainId !== (name === 'hoodi' ? 560048 : 31337)
  ) {
    throw Error('Проверьте ' + source)
  }
  writeFileSync(out, JSON.stringify(data, null, 2))
}
