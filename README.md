# DAO-Ethereum

Смарт-контракт простой DAO с возможностью голосования и передачи голосов между участниками.


## Установка
```shell
npm install
# Компиляция
npx hardhat compile
# Запуск тестов
npx hardhat test
npx hardhat test --verbose
```
## Публичное развёртывание

Смарт-контракт SimpleDAO развёрнут в публичной тестовой
сети Ethereum Hoodi через собственный узел Geth + Nimbus.

- Chain ID: 560048
- Контракт: `0xbD31be31451d9A612E35bebd9bfABd532b6EB6Ef`
- Верификация исходного кода: Exact Match
- ABI: [abi/SimpleDAO.json](abi/SimpleDAO.json)
- Параметры развёртывания: [deployments/hoodi.json](deployments/hoodi.json)

[Смарт-контракт в Etherscan](https://hoodi.etherscan.io/address/0xbD31be31451d9A612E35bebd9bfABd532b6EB6Ef#code)

### Состояние тестирования

- 28 автоматизированных тестов успешно пройдены.
- Локальное функциональное тестирование завершено.
- Публичное развёртывание финализировано.
- Исходный код контракта верифицирован.
- Совместное интеграционное тестирование в Hoodi предстоит.